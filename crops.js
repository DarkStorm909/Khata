/*
 * Crop data for the Khata crop price calculator.
 *
 * `ratePerMaund` holds an ILLUSTRATIVE default market rate (Pakistani Rupees
 * per 40 kg maund). Real mandi prices change daily — users can fix rates for
 * each crop in Settings, or edit the rate in the UI. These defaults make the
 * app usable out of the box.
 *
 * 1 Maund (من) = 40 kg, 1 Ton = 1000 kg  (Pakistan standard).
 */
window.CROPS = [
  { id: "wheat",      name: "Wheat",        urdu: "گندم",      icon: "🌾", ratePerMaund: 3900 },
  { id: "rice",       name: "Rice",         urdu: "چاول",      icon: "🍚", ratePerMaund: 6000 },
  { id: "sugarcane",  name: "Sugarcane",    urdu: "گنّا",      icon: "🎋", ratePerMaund: 425 },
  { id: "cotton",     name: "Cotton",       urdu: "کپاس",      icon: "🌿", ratePerMaund: 8500 },
  { id: "maize",      name: "Maize (Corn)", urdu: "مکئی",      icon: "🌽", ratePerMaund: 4200 },
  { id: "barley",     name: "Barley",       urdu: "جو",        icon: "🌾", ratePerMaund: 3500 },
  { id: "mustard",    name: "Mustard",      urdu: "سرسوں",     icon: "🌱", ratePerMaund: 8000 },
  { id: "sunflower",  name: "Sunflower",    urdu: "سورج مکھی", icon: "🌻", ratePerMaund: 7000 }
];
