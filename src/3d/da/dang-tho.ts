// Bảng dạng đá thô theo loài (không nhập three: trang game nạp ngay, three tải lười). Hình dựng ở hinh-tho.ts.

export const DANG_THO = [
  'luc-giac', 'thach-anh', 'thung', 'tam-luc-giac', 'bat-dien', 'muoi-hai-mat', 'lap-phuong', 'tourmaline',
  'bon-phuong', 'truc-thoi', 'tam-sinh-ba', 'luoi', 'khoi-nghieng', 'cuoi', 'khoi',
] as const;
export type DangTho = (typeof DANG_THO)[number];

/** Tên dạng (giao diện, xem trước). */
export const TEN_DANG_THO: Record<DangTho, string> = {
  'luc-giac': 'lăng trụ sáu cạnh',
  'thach-anh': 'lăng trụ sáu cạnh có mũi',
  thung: 'thùng sáu cạnh',
  'tam-luc-giac': 'tấm sáu cạnh',
  'bat-dien': 'bát diện',
  'muoi-hai-mat': 'mười hai mặt thoi',
  'lap-phuong': 'lập phương',
  tourmaline: 'lăng trụ ba cạnh bo tròn',
  'bon-phuong': 'lăng trụ vuông hai đầu chóp',
  'truc-thoi': 'lăng trụ thoi đầu vát',
  'tam-sinh-ba': 'tấm song tinh sinh ba',
  luoi: 'lăng trụ dẹt',
  'khoi-nghieng': 'khối nghiêng',
  cuoi: 'cuội mòn',
  khoi: 'cục vỡ',
};

const THEO_SLUG: Record<string, DangTho> = {
  'hong-ngoc': 'tam-luc-giac', sapphire: 'thung',
  'kim-cuong': 'bat-dien', spinel: 'bat-dien', sphalerite: 'bat-dien',
  fluorite: 'lap-phuong', pyrite: 'lap-phuong',
  peridot: 'cuoi', 'ngoc-bich': 'cuoi', 'ngoc-bich-jadeite': 'cuoi', opal: 'cuoi', 'ho-phach': 'cuoi', jet: 'cuoi',
  moldavite: 'cuoi', 'ngoc-trai': 'cuoi', 'san-ho': 'khoi', ammolite: 'khoi', obsidian: 'khoi',
  tanzanite: 'truc-thoi', topaz: 'truc-thoi', danburite: 'truc-thoi',
  alexandrite: 'tam-sinh-ba', 'chrysoberyl-mat-meo': 'tam-sinh-ba',
  zircon: 'bon-phuong', cassiterite: 'bon-phuong', vesuvianite: 'bon-phuong', scapolite: 'bon-phuong',
  apophyllite: 'bon-phuong',
  tourmaline: 'tourmaline',
  'thach-anh-tim': 'thach-anh', 'thach-anh-vang': 'thach-anh', ametrine: 'thach-anh', 'thach-anh-khoi': 'thach-anh',
  benitoite: 'tam-luc-giac',
  kyanite: 'luoi', kunzite: 'luoi', hiddenite: 'luoi',
  // Đá khối (vi tinh thể, nhiều khoáng vật): cục vỡ.
  'thach-anh-hong': 'khoi', carnelian: 'khoi', chrysoprase: 'khoi', 'ma-nao': 'khoi', onyx: 'khoi', jasper: 'khoi',
  aventurine: 'khoi', 'mat-ho': 'khoi', 'ngoc-lam': 'khoi', 'lapis-lazuli': 'khoi', malachite: 'khoi',
  chrysocolla: 'khoi', charoite: 'khoi', sugilite: 'khoi', larimar: 'khoi', rhodonite: 'khoi', howlite: 'khoi',
  serpentine: 'khoi', variscite: 'khoi', prehnite: 'khoi', smithsonite: 'khoi', dumortierite: 'khoi',
  sodalite: 'khoi', hematite: 'khoi', pollucite: 'khoi', 'da-mat-troi': 'khoi-nghieng',
};

const THEO_NHOM: Record<string, DangTho> = {
  beryl: 'luc-giac', garnet: 'muoi-hai-mat', feldspar: 'khoi-nghieng', spodumene: 'luoi', 'thach-anh': 'thach-anh',
  corundum: 'thung', chrysoberyl: 'tam-sinh-ba', tourmaline: 'tourmaline', spinel: 'bat-dien',
};

const THEO_HE: Record<string, DangTho> = {
  'Lập phương': 'bat-dien', 'Bốn phương': 'bon-phuong', 'Sáu phương': 'luc-giac', 'Ba phương': 'luc-giac',
  'Trực thoi': 'truc-thoi', 'Một nghiêng': 'khoi-nghieng', 'Ba nghiêng': 'khoi-nghieng', 'Vô định hình': 'cuoi',
};

/** Dạng thô của một loài: theo slug, rồi nhóm khoáng vật, rồi hệ tinh thể; không rõ thì cục vỡ. */
export function dangThoCua(d: { slug?: string; nhom?: string | null; heTinhThe?: string | null }): DangTho {
  return (d.slug && THEO_SLUG[d.slug]) || (d.nhom && THEO_NHOM[d.nhom]) || (d.heTinhThe && THEO_HE[d.heTinhThe]) || 'khoi';
}

/**
 * Vân mặt đá thô (3D-Đ3, quy ước trình bày, decision.md cạnh "Mô hình 3D đá thô"): shader vá trong không gian cục bộ
 * của đá (vat-lieu-da.ts), không cần uv. soc-ngang: sọc vuông góc trục c trên mặt lăng trụ (thạch anh, corundum);
 * soc-doc: sọc dọc trục c (tourmaline, topaz, beryl, spodumene); tam-giac: hố tam giác nông (trigon kim cương, mặt
 * đáy ruby); mo-cat: mặt cuội mòn mờ đều; vo-sot: vết vỡ vỏ sò của cục vỡ. Bậc Thấp chỉ vẽ sọc và hố tam giác.
 */
export const VAN_MAT = ['soc-ngang', 'soc-doc', 'tam-giac', 'mo-cat', 'vo-sot'] as const;
export type VanMat = (typeof VAN_MAT)[number];

export const VAN_MAT_THEO_DANG: Record<DangTho, VanMat> = {
  'luc-giac': 'soc-doc',
  'thach-anh': 'soc-ngang',
  thung: 'soc-ngang',
  'tam-luc-giac': 'tam-giac',
  'bat-dien': 'tam-giac',
  'muoi-hai-mat': 'soc-doc',
  'lap-phuong': 'soc-ngang',
  tourmaline: 'soc-doc',
  'bon-phuong': 'soc-doc',
  'truc-thoi': 'soc-doc',
  'tam-sinh-ba': 'soc-ngang',
  luoi: 'soc-doc',
  'khoi-nghieng': 'soc-ngang',
  cuoi: 'mo-cat',
  khoi: 'vo-sot',
};

/** Vân mặt của một dạng thô; dạng lạ thì vỡ vỏ sò như cục vỡ. */
export function vanMatCua(dang: string | null | undefined): VanMat {
  return (dang && VAN_MAT_THEO_DANG[dang as DangTho]) || 'vo-sot';
}

/** Bậc Thấp chỉ trả phí cho sọc và hố tam giác (một tầng); mo-cat, vo-sot về mặt trơn. */
export const vanMatBacThap = (v: VanMat) => v === 'soc-ngang' || v === 'soc-doc' || v === 'tam-giac';

/** Dạng có đầu vỡ (chỗ tinh thể bám đá mẹ): hinh-tho.ts đánh dấu aVo = 1 cho mặt ở đầu này. */
export const DANG_CO_DAU_VO: readonly DangTho[] = ['luc-giac', 'thach-anh', 'tourmaline', 'truc-thoi', 'luoi'];

/** Dạng dựng dọc trục y rồi đặt nằm (hinh-tho.ts nam()): trục c thành trục x trong không gian cục bộ. */
const DANG_NAM: readonly DangTho[] = ['luc-giac', 'thach-anh', 'thung', 'tourmaline', 'bon-phuong', 'truc-thoi', 'luoi'];

/** Trục c trong không gian cục bộ của khối thô (để vẽ sọc): 'x' khi khối nằm ngang, còn lại 'y'. */
export function trucCCua(dang: string | null | undefined): 'x' | 'y' {
  return dang && DANG_NAM.includes(dang as DangTho) ? 'x' : 'y';
}
