import type { CollectionBeforeDeleteHook } from 'payload'

export const deletePostComments: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'comments',
    where: {
      post: {
        equals: id,
      },
    },
    overrideAccess: true,
    req,
    context: {
      disableRevalidate: true,
    },
  })
}
