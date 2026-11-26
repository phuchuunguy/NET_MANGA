ALTER TABLE `comments`
  ADD COLUMN `parent_comment_id` varchar(100) NULL DEFAULT NULL AFTER `comic_name`,
  ADD INDEX `idx_comments_parent_created` (`parent_comment_id`, `created_at`);
