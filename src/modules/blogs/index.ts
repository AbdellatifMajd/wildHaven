import { prisma } from "@/lib/prisma";
import { PrismaBlogRepository } from "./blog.repository";
import { BlogService } from "./blog.service";

export const blogService = new BlogService(new PrismaBlogRepository(prisma));
export * from "./blog.schema";