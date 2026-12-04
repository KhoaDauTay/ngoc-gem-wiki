// Dữ liệu game cắt theo chế độ (P3): /phong-kiem-dinh/du-lieu-{ban,that-gia,thuat-ngu,nguon-goc}.json.
// Mỗi trang chỉ tải phần mình cần; bản đầy đủ du-lieu.json giữ cho script. Cắt ở src/game/cat-du-lieu.ts.
import type { APIRoute, GetStaticPaths } from 'astro';
import { taoDuLieuGame } from '../../game/xuat-du-lieu';
import { CAT, CHE_DO_DU_LIEU, type CheDoDuLieu } from '../../game/cat-du-lieu';

export const prerender = true;

export const getStaticPaths = (() => CHE_DO_DU_LIEU.map((cheDo) => ({ params: { cheDo } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(JSON.stringify(CAT[params.cheDo as CheDoDuLieu](await taoDuLieuGame())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
