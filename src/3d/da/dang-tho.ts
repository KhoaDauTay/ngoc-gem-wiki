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
