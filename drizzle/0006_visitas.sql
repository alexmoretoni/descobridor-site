CREATE TABLE `visit_counts` (
	`day` text NOT NULL,
	`page` text NOT NULL,
	`visits` integer DEFAULT 0 NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `page`)
) WITHOUT ROWID;
--> statement-breakpoint
CREATE TABLE `visitors_online` (
	`id` text PRIMARY KEY NOT NULL,
	`page` text NOT NULL,
	`seen_at` integer NOT NULL
) WITHOUT ROWID;
