// Build scripts are deployed with the repository but are not part of the site: answer 404.
export const onRequest = () => new Response('Not found', { status: 404, headers: { 'x-robots-tag': 'noindex' } });
