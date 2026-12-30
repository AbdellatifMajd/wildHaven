-- The sessions of an account end when its password or its role changes. A new column with a
-- default value: the previous version of the application keeps working.
ALTER TABLE `User` ADD COLUMN `sessionVersion` INTEGER NOT NULL DEFAULT 0;
