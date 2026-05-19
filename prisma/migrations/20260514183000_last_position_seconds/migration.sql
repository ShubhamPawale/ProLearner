-- Migrate watch position from milliseconds to whole seconds.
ALTER TABLE `video_progress` ADD COLUMN `last_position_seconds` INTEGER NOT NULL DEFAULT 0;
UPDATE `video_progress` SET `last_position_seconds` = GREATEST(0, FLOOR(`watchedMs` / 1000));
ALTER TABLE `video_progress` DROP COLUMN `watchedMs`;
