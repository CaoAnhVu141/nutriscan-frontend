
export const ALLERGY_SUGGESTIONS = [
  'Hải sản',
  'Tôm',
  'Cua',
  'Đậu phộng',
  'Hạt điều',
  'Hạnh nhân',
  'Sữa bò',
  'Trứng',
  'Đậu nành',
  'Lúa mì',
  'Mè',
  'Nhộng tằm',
] as const

export const DISLIKE_SUGGESTIONS = [
  'Hành tây',
  'Hành lá',
  'Mướp đắng',
  'Rau mùi',
  'Sầu riêng',
  'Mắm tôm',
  'Nội tạng',
  'Cà tím',
  'Ớt',
  'Gừng',
  'Tỏi',
  'Thì là',
] as const

export const CUISINE_SUGGESTIONS = [
  'Việt Nam',
  'Hàn Quốc',
  'Nhật Bản',
  'Trung Hoa',
  'Thái Lan',
  'Ấn Độ',
  'Ý',
  'Pháp',
  'Mexico',
  'Địa Trung Hải',
  'Âu - Mỹ',
  'Chay',
] as const

export function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}
