import { handler, json, searchParams } from "@/lib/http";
import { currentUser } from "@/lib/auth/current-user";
import {
  blogService,
  createBlogSchema,
  blogFiltersSchema,
} from "@/modules/blogs";
import { uploadImage, imageSchema } from "@/lib/storage";

export const GET = handler(async (req) => {
  const filters = blogFiltersSchema.parse(searchParams(req));
  return json(await blogService.list(filters));
});

export const POST = handler(async (req) => {
  const { id: authorId } = currentUser(req);

  const form = await req.formData();

  const { coverImage, ogImage, ...fields } =
    Object.fromEntries(form.entries());

  const input = createBlogSchema.parse(fields);

  const cover = imageSchema.optional().parse(coverImage);
  const og = imageSchema.optional().parse(ogImage);

  const coverPath = cover
    ? await uploadImage(cover, "blogs")
    : undefined;

  const ogPath = og
    ? await uploadImage(og, "blogs")
    : coverPath;

  const blog = await blogService.create(
    {
      ...input,
      coverImage: coverPath,
      ogImage: ogPath,
    },
    authorId
  );

  return json(blog, 201);
});