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
exports.handleDeleteCommentAsAdmin = exports.handleMarkUserCommentAsSpam = exports.handleUpdateVipLevels = exports.handleUpdateUserRole = exports.handleGetAllFeedbacks = exports.handleGetAllNotifications = exports.handleGetAllComments = exports.handleGetAllUsers = void 0;
const define_1 = require("../lib/define");
const mysql_1 = __importDefault(require("../database/mysql"));
const handleGetAllUsers = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_select = `
      SELECT users.id, users.name, users.email, users.type_account,
      users.account_status, users.created_at, roles.name as role, vip_levels.level as vip_level
      from users, roles, vip_levels
      where users.role_id = roles.id and users.vip_level_id = vip_levels.id
    `;
        const [rows] = yield mysql_1.default.promise().query(sql_select);
        return {
            status: "success",
            data: {
                users: rows,
            },
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleGetAllUsers = handleGetAllUsers;
const handleGetAllComments = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_select_by_page = `
      SELECT c.id, c.content, c.created_at, u.name, u.id as user_id,
        c.user_id, c.comic_slug, c.is_spam, c.is_deleted, c.comic_name
      FROM comments c, users u
      WHERE c.user_id = u.id
      ORDER BY created_at DESC
    `;
        const [rows] = yield mysql_1.default.promise().query(sql_select_by_page);
        return {
            status: "success",
            data: {
                comments: rows,
            },
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleGetAllComments = handleGetAllComments;
const handleGetAllNotifications = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_select = `
      SELECT * FROM notification
      where is_deleted = 0 and type = 'system'
      ORDER BY created_at DESC`;
        const [rows] = yield mysql_1.default.promise().query(sql_select);
        return {
            status: "success",
            data: {
                notifications: rows,
            },
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleGetAllNotifications = handleGetAllNotifications;
const handleGetAllFeedbacks = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_select = `
      Select 
        user_feedback.id, user_feedback.title,
        user_feedback.description, user_feedback.created_at, 
        users.name, users.email, users.id as user_id
      from user_feedback, users
      where user_feedback.user_id = users.id
      ORDER BY created_at DESC`;
        const [rows] = yield mysql_1.default.promise().query(sql_select);
        return {
            status: "success",
            data: {
                feedbacks: rows,
            },
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleGetAllFeedbacks = handleGetAllFeedbacks;
const handleUpdateUserRole = (userId, role) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_update = `
      UPDATE users
      SET role_id = (SELECT id FROM roles WHERE name = '${role}')
      WHERE id = '${userId}'
    `;
        const response = yield mysql_1.default.promise().query(sql_update);
        if (role === "user") {
            yield mysql_1.default.promise().query(`
        UPDATE users
        SET vip_level_id = (
          SELECT id FROM vip_levels
          WHERE is_admin_only = 0
          ORDER BY level DESC
          LIMIT 1
        )
        WHERE id = '${userId}'
        AND vip_level_id IN (
          SELECT id FROM vip_levels
          WHERE is_admin_only = 1
        )
      `);
        }
        if (response[0].affectedRows === 0) {
            return {
                status: "error",
                message: "Cập nhật vai trò thất bại",
            };
        }
        return {
            status: "success",
            message: "Cập nhật vai trò thành công",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleUpdateUserRole = handleUpdateUserRole;
const handleUpdateVipLevels = (userId, idLevel) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const sql_validate = `
      SELECT vip_levels.is_admin_only, roles.name as role
      FROM users, roles, vip_levels
      WHERE users.role_id = roles.id
      AND users.id = ?
      AND vip_levels.id = ?
      LIMIT 1
    `;
        const [rows] = yield mysql_1.default
            .promise()
            .query(sql_validate, [userId, idLevel]);
        if (rows.length === 0) {
            return {
                status: "error",
                message: "VIP level or user does not exist!",
            };
        }
        if (rows[0].is_admin_only === 1 && rows[0].role !== "admin") {
            return {
                status: "error",
                message: "This VIP level is only for admin!",
            };
        }
        const sql_update = `
      UPDATE users
      SET vip_level_id = ?
      WHERE id = ?
    `;
        const response = yield mysql_1.default
            .promise()
            .query(sql_update, [idLevel, userId]);
        if (response[0].affectedRows === 0) {
            return {
                status: "error",
                message: "Cập nhật cấp độ VIP thất bại!",
            };
        }
        return {
            status: "success",
            message: "Cập nhật cấp độ VIP thành công!",
            userId,
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleUpdateVipLevels = handleUpdateVipLevels;
const handleMarkUserCommentAsSpam = (commentId) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        console.log(commentId);
        // nếu is_spam là 1 thì thành 0 và ngược lại
        const sql_update = `
      UPDATE comments
      SET is_spam = CASE WHEN is_spam = 1 THEN 0 ELSE 1 END
      WHERE id = '${commentId}'
    `;
        const sql_select = `
      SELECT is_spam
      FROM comments
      WHERE id = '${commentId}'
    `;
        const response = yield mysql_1.default.promise().query(sql_update);
        const [rows] = yield mysql_1.default.promise().query(sql_select);
        if (response[0].affectedRows === 0) {
            return {
                status: "error",
                message: "Đánh dấu spam thất bại",
            };
        }
        let message = "";
        if (((_a = rows[0]) === null || _a === void 0 ? void 0 : _a.is_spam) === 1) {
            message = "Đã đánh dấu bình luận này là spam";
        }
        else {
            message = "Đã bỏ đánh dấu spam cho bình luận này";
        }
        return {
            status: "success",
            message,
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleMarkUserCommentAsSpam = handleMarkUserCommentAsSpam;
const handleDeleteCommentAsAdmin = (commentId, userId) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const [adminRows] = yield mysql_1.default
            .promise()
            .query(`SELECT users.id FROM users
         JOIN roles ON users.role_id = roles.id
         WHERE users.id = ? AND roles.name = 'admin'
         LIMIT 1`, [userId]);
        if (adminRows.length === 0) {
            return {
                status: "error",
                message: "Bạn không có quyền xóa bình luận.",
            };
        }
        const [result] = yield mysql_1.default
            .promise()
            .query(`UPDATE comments SET is_deleted = 1
         WHERE (id = ? OR parent_comment_id = ?) AND is_deleted = 0`, [commentId, commentId]);
        if (result.affectedRows === 0) {
            return {
                status: "error",
                message: "Bình luận không tồn tại hoặc đã bị xóa.",
            };
        }
        return {
            status: "success",
            message: "Đã xóa bình luận.",
        };
    }
    catch (error) {
        console.log(error);
        return define_1.error_server;
    }
});
exports.handleDeleteCommentAsAdmin = handleDeleteCommentAsAdmin;
