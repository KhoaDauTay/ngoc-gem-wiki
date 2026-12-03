// Dữ liệu game Phòng kiểm định, sinh lúc build thành file tĩnh /phong-kiem-dinh/du-lieu.json.
// Hợp đồng dữ liệu: docs/game/du-lieu-game.md. Không chứa tinNguong.
import type { APIRoute } from 'astro';
import { taoDuLieuGame } from '../../game/xuat-du-lieu';

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await taoDuLieuGame()), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
