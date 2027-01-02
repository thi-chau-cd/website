export default {
  reactStrictMode: true,
  // career.<your domain> opens the career page and clip.<your domain> the clip; the main domain keeps the 3D stage.
  rewrites: async () => ({
    beforeFiles: ['career', 'clip'].map((page) => ({ source: '/', has: [{ type: 'host', value: `${page}\\..+` }], destination: `/${page}` })),
  }),
  redirects: async () => [{ source: '/resume', destination: '/career', permanent: true }],
}
