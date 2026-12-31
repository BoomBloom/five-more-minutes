// The streets of Msheireb and Souq Waqif, simplified by hand from OpenStreetMap.
// Points are real metres (east, south) from 25.2872 N, 51.5300 E. The game shows them at about one third of their size.

export interface Point { x: number; z: number }
export interface Street { name: string; arabic: string; width: number; points: Point[] }

export const SCALE = 0.34;
export const place = (east: number, south: number): Point => ({ x: Math.round((east - 72) * SCALE * 100) / 100, z: Math.round(south * SCALE * 100) / 100 });
const line = (...n: number[]): Point[] => Array.from({ length: n.length / 2 }, (_, i) => place(n[i * 2], n[i * 2 + 1]));

export const STREETS: Street[] = [
  // Wide, sunny roads
  { name: "Al Rayyan Road", arabic: "طريق الريان", width: 13, points: line(-324, -124, -182, -106, 4, -103) },
  { name: "Abdullah Bin Thani Street", arabic: "شارع عبدالله بن ثاني", width: 12, points: line(-324, -124, -321, -45, -258, 90, -224, 190, -182, 352) },
  { name: "Wadi Mushaireb Street", arabic: "شارع وادي مشيرب", width: 12, points: line(-182, 352, -20, 272, 112, 193) },
  { name: "Ali Bin Abdulla Street", arabic: "شارع علي بن عبدالله", width: 12, points: line(112, 193, 290, 132, 380, 114, 470, 108) },
  { name: "Grand Hamad Street", arabic: "شارع حمد الكبير", width: 13, points: line(470, 108, 465, -85, 452, -272) },
  { name: "Abdulla Bin Jasim Street", arabic: "شارع عبدالله بن جاسم", width: 12, points: line(452, -272, 310, -310, 150, -352, -2, -352) },
  { name: "Jasim Bin Mohammed Street", arabic: "شارع جاسم بن محمد", width: 13, points: line(-2, -352, -3, -180, 4, -103, 35, 16, 75, 135, 112, 193) },
  // Shaded lanes
  { name: "Bin Jalmood Street", arabic: "شارع بن جلمود", width: 7, points: line(-258, 90, -160, 62, 36, 19) },
  { name: "Sikkat Wadi Msheireb", arabic: "سكة وادي مشيرب", width: 7, points: line(-198, 290, -131, 255, -37, 205, 8, 164, 82, 146) },
  { name: "Msheireb sikka", arabic: "سكة مشيرب", width: 7, points: line(-287, 28, -180, -5, -118, -37, -52, -49, 18, -49) },
  { name: "Al Jasra Street", arabic: "شارع الجسرة", width: 7, points: line(4, -103, 142, -95, 132, -150, 133, -281, 137, -352) },
  { name: "Sahet Al Souq", arabic: "ساحة السوق", width: 7, points: line(142, -95, 189, -100, 256, -13, 300, 38, 341, 63, 361, 118) },
  { name: "Souq Waqif", arabic: "سوق واقف", width: 7, points: line(88, 155, 130, 148, 205, 98, 300, 38, 326, -10, 332, -100, 371, -171, 402, -285) },
  // Narrow shortcuts
  { name: "Radwani passage", arabic: "ممر الرضواني", width: 5, points: line(-52, -104, -52, 38) },
  { name: "Msheireb passage", arabic: "ممر مشيرب", width: 5, points: line(-122, 54, -105, 241) },
  { name: "Gold passage", arabic: "ممر الذهب", width: 5, points: line(222, -57, 307, -79, 391, -81, 465, -85) },
];
