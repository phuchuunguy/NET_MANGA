"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleUnlikeComment = exports.handleLikeComment = exports.handleUpdateComment = exports.handleDeleteComment = exports.handleCreateComment = exports.handleGetComments = void 0;
const mysql_1 = __importDefault(require("../database/mysql"));
const define_1 = require("../lib/define");
const uuid_1 = require("uuid");
const formatCommentRows = (rows) => rows.map((row) => (Object.assign(Object.assign({}, row), { liked_by_users: row.liked_by_users
        ? row.liked_by_users.split(",").map((item) => {
            const [userId, userName, avatar] = item.split(";");
            return { userId, userName, avatar };
        })
        : [] })));
const handleGetComments = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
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
        const [rootRows] = yield mysql_1.default
            .promise()
            .query(sql_select_roots, [comicSlug, safeLimit, offset]);
        const [rootCountRows] = yield mysql_1.default.promise().query(`SELECT COUNT(*) AS total FROM comments
       WHERE comic_slug = ? AND is_deleted = 0 AND parent_comment_id IS NULL`, [comicSlug]);
        const [allCountRows] = yield mysql_1.default.promise().query(`SELECT COUNT(*) AS total FROM comments
       WHERE comic_slug = ? AND is_deleted = 0`, [comicSlug]);
        const rootIds = rootRows.map((row) => row.comment_id);
        let replies = [];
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
            const [replyRows] = yield mysql_1.default
                .promise()
                .query(sql_select_replies, [...rootIds, comicSlug]);
            replies = formatCommentRows(replyRows);
        }
        const repliesByParent = new Map();
        replies.forEach((reply) => {
            var _a;
            const parentReplies = (_a = repliesByParent.get(reply.parent_comment_id)) !== null && _a !== void 0 ? _a : [];
            parentReplies.push(reply);
            repliesByParent.set(reply.parent_comment_id, parentReplies);
        });
        const finalData = formatCommentRows(rootRows).map((comment) => {
            var _a;
            return (Object.assign(Object.assign({}, comment), { replies: (_a = repliesByParent.get(comment.comment_id)) !== null && _a !== void 0 ? _a : [] }));
        });
        return {
            status: "success",
            message: "Lấy thông tin bình luận thành công!",
            data: {
                items: finalData,
                totalItems: rootCountRows[0].total,
                totalComments: allCountRows[0].total,
            },
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleGetComments = handleGetComments;
const handleCreateComment = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { userId, content, comicSlug, chapter, comicName, parentCommentId, } = rawData;
        const id = (0, uuid_1.v4)();
        if (parentCommentId) {
            const [parentRows] = yield mysql_1.default.promise().query(`SELECT id, comic_slug, parent_comment_id, is_deleted
         FROM comments WHERE id = ? LIMIT 1`, [parentCommentId]);
            const parent = parentRows[0];
            if (!parent ||
                parent.is_deleted ||
                parent.comic_slug !== comicSlug ||
                parent.parent_comment_id !== null) {
                return {
                    status: "error",
                    message: "Không thể trả lời bình luận này.",
                };
            }
        }
        const [response] = yield mysql_1.default.promise().query(`INSERT INTO comments
        (id, user_id, content, comic_slug, chapter, comic_name, parent_comment_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, [
            id,
            userId,
            content.trim(),
            comicSlug,
            chapter !== null && chapter !== void 0 ? chapter : "",
            comicName,
            parentCommentId !== null && parentCommentId !== void 0 ? parentCommentId : null,
        ]);
        if ((response === null || response === void 0 ? void 0 : response.affectedRows) === 0) {
            return {
                status: "error",
                message: "Tạo bình luận thất bại!",
            };
        }
        return {
            status: "success",
            message: "Tạo bình luận thành công!",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleCreateComment = handleCreateComment;
const handleDeleteComment = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { commentId, userId } = rawData;
    try {
        const [ownedComments] = yield mysql_1.default
            .promise()
            .query("SELECT id FROM comments WHERE id = ? AND user_id = ? AND is_deleted = 0 LIMIT 1", [commentId, userId]);
        if (ownedComments.length === 0) {
            return {
                status: "error",
                message: "Xóa bình luận thất bại!",
            };
        }
        const [response] = yield mysql_1.default.promise().query(`UPDATE comments SET is_deleted = 1
       WHERE (id = ? AND user_id = ?) OR parent_comment_id = ?`, [commentId, userId, commentId]);
        if (((_a = response === null || response === void 0 ? void 0 : response[0]) === null || _a === void 0 ? void 0 : _a.affectedRows) === 0) {
            return {
                status: "error",
                message: "Xóa bình luận thất bại!",
            };
        }
        return {
            status: "success",
            message: "Xóa bình luận thành công!",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleDeleteComment = handleDeleteComment;
const handleUpdateComment = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const { id, userId, content } = rawData;
    try {
        const sql_update = `
      Update comments 
      set content = '${content}'
      where id = '${id}' and user_id = '${userId}'
    `;
        const response = yield mysql_1.default.promise().query(sql_update);
        if (((_a = response === null || response === void 0 ? void 0 : response[0]) === null || _a === void 0 ? void 0 : _a.affectedRows) === 0) {
            return {
                status: "error",
                message: "Cập nhật bình luận thất bại!",
            };
        }
        return {
            status: "success",
            message: "Cập nhật bình luận thành công!",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleUpdateComment = handleUpdateComment;
const handleLikeComment = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { commentId, userId } = rawData;
        const id = (0, uuid_1.v4)();
        const sql_like_comment = `
      Insert into likes (id, comment_id, user_id)
      values ('${id}', '${commentId}', '${userId}')
    `;
        const response = yield mysql_1.default.promise().query(sql_like_comment);
        if (((_a = response === null || response === void 0 ? void 0 : response[0]) === null || _a === void 0 ? void 0 : _a.affectedRows) === 0) {
            return {
                status: "error",
                message: "like comment failed",
            };
        }
        return {
            status: "success",
            message: "like comment",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleLikeComment = handleLikeComment;
const handleUnlikeComment = (rawData) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { commentId, userId } = rawData;
        const sql_dislike_comment = `
      Delete from likes
      where comment_id = '${commentId}' and user_id = '${userId}'
    `;
        const response = yield mysql_1.default.promise().query(sql_dislike_comment);
        if (((_a = response === null || response === void 0 ? void 0 : response[0]) === null || _a === void 0 ? void 0 : _a.affectedRows) === 0) {
            return {
                status: "error",
                message: "dislike comment failed",
            };
        }
        return {
            status: "success",
            message: "dislike comment",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleUnlikeComment = handleUnlikeComment;
