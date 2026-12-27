-- The group photo taken at lunch is removed from the public site (owner's request, 2026-12-22).
-- Its file is deleted from public/images/photos, so no trip may keep pointing to it.
-- Only this path is removed: the other photos, their order and every text are unchanged.

UPDATE `Experience`
SET `images` = JSON_REMOVE(
        `images`,
        JSON_UNQUOTE(JSON_SEARCH(`images`, 'one', '/images/photos/hiking-ascent-mount-toubkal-02.jpg'))
    ),
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE JSON_SEARCH(`images`, 'one', '/images/photos/hiking-ascent-mount-toubkal-02.jpg') IS NOT NULL;

-- Share image: the trip's first photo takes over.
UPDATE `Experience`
SET `ogImage` = JSON_UNQUOTE(JSON_EXTRACT(`images`, '$[0]')),
    `updatedAt` = CURRENT_TIMESTAMP(3)
WHERE `ogImage` = '/images/photos/hiking-ascent-mount-toubkal-02.jpg';
