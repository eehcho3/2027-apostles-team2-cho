import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 미리보기는 샌드박스 밖에서 열린다: 0.0.0.0 에 붙고 모든 호스트를 받는다.
// /api 는 같은 샌드박스의 wrangler dev(8787)로 넘긴다. 배포 뒤에는 같은 Worker 가 받는다.
const pagesBase = "/goweul-2027-2/";
const pagesSite = `https://eehcho3.github.io${pagesBase}`;

export default defineConfig(({ mode }) => {
  const pages = mode === "github-pages";
  if (pages) {
    const base = process.env.VITE_DEVOTION_API_ORIGIN ?? "";
    if (!/^https:\/\/[a-z0-9][a-z0-9.-]*$/i.test(base)) throw new Error("GitHub Pages에 연결할 공유 기록 주소가 필요해요.");
  }
  return {
    base: pages ? pagesBase : "/",
    plugins: [react(), tailwindcss(), {
      name: "goweul-pages-metadata",
      transformIndexHtml: html => pages ? html.replaceAll("https://goweul-2027-2.baze.cloud/", pagesSite) : html,
    }],
    server: { host: "0.0.0.0", port: 5173, allowedHosts: true, proxy: { "/api": "http://127.0.0.1:8787" } },
  };
});
