CREATE TABLE `pix_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`mode` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`status` text NOT NULL,
	`qr_code` text NOT NULL,
	`qr_image` text NOT NULL,
	`expires_at` text NOT NULL,
	`checked_at` text NOT NULL,
	`paid_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `pix_payments_order` ON `pix_payments` (`order_id`);--> statement-breakpoint
ALTER TABLE `orders` ADD `payment_status` text DEFAULT '' NOT NULL;