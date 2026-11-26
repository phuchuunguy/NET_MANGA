import connection from "../database/mysql";
import { error_server } from "../lib/define";
import {
  rawDataCreateComment,
  rawDataDeleteComment,
  rawDataGetComments,
  rawDataLikeComment,
  rawDataUnlikeComment,
  rawDataUpdateComment,
} from "../lib/types";
import { v4 as uuidv4 } from "uuid";

const formatCommentRows = (rows: any[]) =>
  rows.map((row) => ({
    ...row,
    liked_by_users: row.liked_by_users
      ? row.liked_by_users.split(",").map((item: string) => {
          const [userId, userName, avatar] = item.split(";");
          return { userId, userName, avatar };
        })
      : [],
  }));

export const handleGetComments = async (rawData: rawDataGetComments) => {
  const { comicSlug, limit, page, sort } = rawData;

  const parsedLimit = Number.parseInt(limit, 10);
  const parsedPage = Number.parseInt(page, 10);
  const safeLimit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(parsedLimit, 50))
    : 10;
  const safePage = Number.isFinite(parsedPage) ? Math.max(parsedPage, 1) : 1;
  const offset = (safePage - 1) * safeLimit;
  const order = sort === "asc" ? "ASC" : "DESC";

  try {
    const sql_select_roots = `
      SELECT
          c.id AS comment_id,
          c.content,
          c.user_id,
          c.chapter,
          c.parent_comment_id,
          c.is_spam,
          c.created_at,
          r.name AS role_name,
          u.avatar AS user_avatar,
          u.name AS user_name,
          v.nickname AS nickname,
          v.level as vip_level,
          COUNT(l.id) AS like_count,
          GROUP_CONCAT(DISTINCT CONCAT(l.user_id, ';', u_liker.name, ';', u_liker.avatar)) AS liked_by_users
      FROM comments c
      JOIN users u ON c.user_id = u.id
      JOIN roles r ON u.role_id = r.id
      JOIN vip_levels v ON u.vip_level_id = v.id
      LEFT JOIN likes l ON c.id = l.comment_id
      LEFT JOIN users u_liker ON l.user_id = u_liker.id
      WHERE c.comic_slug = ? AND c.is_deleted = 0
        AND c.parent_comment_id IS NULL
      GROUP BY c.id, c.content, c.user_id, c.chapter, c.parent_comment_id,
        c.is_spam, c.created_at, r.name, u.avatar, u.name, v.nickname, v.level
      ORDER BY c.created_at ${order}, c.id ${order}
      LIMIT ? OFFSET ?
    `;

    const [rootRows]: any = await connection
      .promise()
      .query(sql_select_roots, [comicSlug, safeLimit, offset]);
    const [rootCountRows]: any = await connection.promise().query(
      `SELECT COUNT(*) AS total FROM comments
       WHERE comic_slug = ? AND is_deleted = 0 AND parent_comment_id IS NULL`,
      [comicSlug]
    );
    const [allCountRows]: any = await connection.promise().query(
      `SELECT COUNT(*) AS total FROM comments
       WHERE comic_slug = ? AND is_deleted = 0`,
      [comicSlug]
    );

    const rootIds = rootRows.map((row: any) => row.comment_id);
    let replies: any[] = [];
    if (rootIds.length > 0) {
      const sql_select_replies = `
      SELECT
          c.id AS comment_id,
          c.content,
          c.user_id,
          c.comic_slug,
          c.chapter,
          c.parent_comment_id,
          c.is_spam,
          c.created_at,
          r.name AS role_name,
          u.avatar AS user_avatar,
          u.name AS user_name,
          v.nickname AS nickname,
          v.level AS vip_level,
          COUNT(l.id) AS like_count,
          GROUP_CONCAT(DISTINCT CONCAT(l.user_id, ';', u_liker.name, ';', u_liker.avatar)) AS liked_by_users
      FROM comments c
      JOIN users u ON c.user_id = u.id
      JOIN roles r ON u.role_id = r.id
      JOIN vip_levels v ON u.vip_level_id = v.id
      LEFT JOIN likes l ON c.id = l.comment_id
      LEFT JOIN users u_liker ON l.user_id = u_liker.id
      WHERE c.parent_comment_id IN (${rootIds.map(() => "?").join(",")})
        AND c.comic_slug = ?
        AND c.is_deleted = 0
      GROUP BY c.id, c.content, c.user_id, c.comic_slug, c.chapter,
        c.parent_comment_id, c.is_spam, c.created_at, r.name, u.avatar,
        u.name, v.nickname, v.level
      ORDER BY c.created_at ASC, c.id ASC
      `;
      const [replyRows]: any = await connection
        .promise()
        .query(sql_select_replies, [...rootIds, comicSlug]);
      replies = formatCommentRows(replyRows);
    }

    const repliesByParent = new Map<string, any[]>();
    replies.forEach((reply) => {
      const parentReplies = repliesByParent.get(reply.parent_comment_id) ?? [];
      parentReplies.push(reply);
      repliesByParent.set(reply.parent_comment_id, parentReplies);
    });

    const finalData = formatCommentRows(rootRows).map((comment) => ({
      ...comment,
      replies: repliesByParent.get(comment.comment_id) ?? [],
    }));

    return {
      status: "success",
      message: "Lấy thông tin bình luận thành công!",
      data: {
        items: finalData,
        totalItems: rootCountRows[0].total,
        totalComments: allCountRows[0].total,
      },
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};

export const handleCreateComment = async (rawData: rawDataCreateComment) => {
  try {
    const {
      userId,
      content,
      comicSlug,
      chapter,
      comicName,
      parentCommentId,
    } = rawData;
    const id = uuidv4();

    if (parentCommentId) {
      const [parentRows]: any = await connection.promise().query(
        `SELECT id, comic_slug, parent_comment_id, is_deleted
         FROM comments WHERE id = ? LIMIT 1`,
        [parentCommentId]
      );
      const parent = parentRows[0];

      if (
        !parent ||
        parent.is_deleted ||
        parent.comic_slug !== comicSlug ||
        parent.parent_comment_id !== null
      ) {
        return {
          status: "error",
          message: "Không thể trả lời bình luận này.",
        };
      }
    }

    const [response]: any = await connection.promise().query(
      `INSERT INTO comments
        (id, user_id, content, comic_slug, chapter, comic_name, parent_comment_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        content.trim(),
        comicSlug,
        chapter ?? "",
        comicName,
        parentCommentId ?? null,
      ]
    );

    if (response?.affectedRows === 0) {
      return {
        status: "error",
        message: "Tạo bình luận thất bại!",
      };
    }

    return {
      status: "success",
      message: "Tạo bình luận thành công!",
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};

export const handleDeleteComment = async (rawData: rawDataDeleteComment) => {
  const { commentId, userId } = rawData;

  try {
    const [ownedComments]: any = await connection
      .promise()
      .query(
        "SELECT id FROM comments WHERE id = ? AND user_id = ? AND is_deleted = 0 LIMIT 1",
        [commentId, userId]
      );

    if (ownedComments.length === 0) {
      return {
        status: "error",
        message: "Xóa bình luận thất bại!",
      };
    }

    const [response]: any = await connection.promise().query(
      `UPDATE comments SET is_deleted = 1
       WHERE (id = ? AND user_id = ?) OR parent_comment_id = ?`,
      [commentId, userId, commentId]
    );

    if (response?.[0]?.affectedRows === 0) {
      return {
        status: "error",
        message: "Xóa bình luận thất bại!",
      };
    }

    return {
      status: "success",
      message: "Xóa bình luận thành công!",
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};

export const handleUpdateComment = async (rawData: rawDataUpdateComment) => {
  const { id, userId, content } = rawData;

  try {
    const sql_update = `
      Update comments 
      set content = '${content}'
      where id = '${id}' and user_id = '${userId}'
    `;

    const response: any = await connection.promise().query(sql_update);

    if (response?.[0]?.affectedRows === 0) {
      return {
        status: "error",
        message: "Cập nhật bình luận thất bại!",
      };
    }

    return {
      status: "success",
      message: "Cập nhật bình luận thành công!",
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};

export const handleLikeComment = async (rawData: rawDataLikeComment) => {
  try {
    const { commentId, userId } = rawData;

    const id = uuidv4();

    const sql_like_comment = `
      Insert into likes (id, comment_id, user_id)
      values ('${id}', '${commentId}', '${userId}')
    `;

    const response: any = await connection.promise().query(sql_like_comment);

    if (response?.[0]?.affectedRows === 0) {
      return {
        status: "error",
        message: "like comment failed",
      };
    }

    return {
      status: "success",
      message: "like comment",
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};

export const handleUnlikeComment = async (rawData: rawDataUnlikeComment) => {
  try {
    const { commentId, userId } = rawData;

    const sql_dislike_comment = `
      Delete from likes
      where comment_id = '${commentId}' and user_id = '${userId}'
    `;
    const response: any = await connection.promise().query(sql_dislike_comment);

    if (response?.[0]?.affectedRows === 0) {
      return {
        status: "error",
        message: "dislike comment failed",
      };
    }

    return {
      status: "success",
      message: "dislike comment",
    };
  } catch (error) {
    console.log(error);
    return error_server;
  }
};
