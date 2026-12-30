import { prisma } from "@/lib/prisma";
import { deleteUploads } from "@/lib/storage";
import * as formerSlugs from "@/modules/shared/former-slugs";
import { PrismaBlogRepository } from "./blog.repository";
import { BlogService } from "./blog.service";

export const blogService = new BlogService(new PrismaBlogRepository(prisma), formerSlugs, deleteUploads);
export * from "./blog.schema";
export * from "./guide.texts";
