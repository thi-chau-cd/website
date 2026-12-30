export default {
  reactStrictMode: true,
  // career.<your domain> opens the career page; the main domain keeps the 3D stage.
  rewrites: async () => ({
    beforeFiles: [{ source: '/', has: [{ type: 'host', value: 'career\\..+' }], destination: '/career' }],
  }),
  redirects: async () => [{ source: '/resume', destination: '/career', permanent: true }],
}
