// Post drafts and catalog sources (including posts dated in the future) are not public: answer 404.
export const onRequest = () => new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
