export interface Place {
  id: string;
  name: string;
  category: 'school' | 'college' | 'hospital' | 'coaching' | 'shop' | 'area' | 'market' | 'other';
  lat: number;
  lng: number;
  address: string;
  source?: 'preset' | 'user' | 'external';
}

export const CATEGORIES = [
  { id: 'school', name: 'Schools', icon: 'School' },
  { id: 'college', name: 'Colleges', icon: 'GraduationCap' },
  { id: 'hospital', name: 'Hospitals', icon: 'Hospital' },
  { id: 'coaching', name: 'Coaching Centres', icon: 'BookOpen' },
  { id: 'shop', name: 'Shops & Malls', icon: 'ShoppingBag' },
  { id: 'area', name: 'Areas/Colonies', icon: 'Map' },
  { id: 'market', name: 'Markets', icon: 'Store' },
  { id: 'other', name: 'Other Places', icon: 'MapPin' },
] as const;

export const PANIPAT_PLACES: Place[] = [
  // Colleges
  { id: 'piet', name: 'PIET (Panipat Institute of Engineering & Technology)', category: 'college', lat: 29.2447, lng: 76.9839, address: '70 KM Milestone, GT Road, Samalkha' },
  { id: 'arya-college', name: 'Arya College', category: 'college', lat: 29.3954, lng: 76.9682, address: 'GT Road, Panipat' },
  { id: 'sd-college', name: 'SD College', category: 'college', lat: 29.3876, lng: 76.9721, address: 'GT Road, Panipat' },
  { id: 'geeta-institute', name: 'Geeta Institute of Management & Technology', category: 'college', lat: 29.3500, lng: 76.9200, address: 'Gohana Road, Panipat' },
  
  // Schools
  { id: 'dps-panipat', name: 'Delhi Public School (DPS) Panipat City', category: 'school', lat: 29.4200, lng: 76.9800, address: 'GT Road, Panipat' },
  { id: 'bal-vikas', name: 'Bal Vikas School', category: 'school', lat: 29.3980, lng: 76.9550, address: 'Model Town, Panipat' },
  { id: 'st-marys', name: 'St. Mary\'s Convent School', category: 'school', lat: 29.4050, lng: 76.9620, address: 'GT Road, Panipat' },
  { id: 'sd-vidya-mandir', name: 'SD Vidya Mandir', category: 'school', lat: 29.3920, lng: 76.9750, address: 'HUDA, Panipat' },

  // Hospitals
  { id: 'prem-hospital', name: 'Prem Hospital', category: 'hospital', lat: 29.3910, lng: 76.9650, address: 'Bishnoi Colony, Panipat' },
  { id: 'cygnus-hospital', name: 'Cygnus Maharaja Aggarsain Hospital', category: 'hospital', lat: 29.4020, lng: 76.9710, address: 'GT Road, Panipat' },
  { id: 'ravindra-hospital', name: 'Ravindra Hospital', category: 'hospital', lat: 29.3850, lng: 76.9580, address: 'Model Town, Panipat' },

  // Shops & Malls
  { id: 'mittal-mega-mall', name: 'Mittal Mega Mall', category: 'shop', lat: 29.4120, lng: 76.9780, address: 'Sector 25, Panipat' },
  { id: 'fun-city-mall', name: 'Fun City Mall', category: 'shop', lat: 29.3940, lng: 76.9700, address: 'GT Road, Panipat' },
  { id: 'pachranga', name: 'Pachranga Foods (Famous Shop)', category: 'shop', lat: 29.3890, lng: 76.9660, address: 'GT Road, Panipat' },
  { id: 'insar-bazar', name: 'Insar Bazar', category: 'shop', lat: 29.3970, lng: 76.9640, address: 'Old City, Panipat' },

  // Other
  { id: 'panipat-junction', name: 'Panipat Junction Railway Station', category: 'other', lat: 29.3945, lng: 76.9590, address: 'Station Road, Panipat' },
  { id: 'kala-amb', name: 'Kala Amb Park', category: 'other', lat: 29.4500, lng: 77.0500, address: 'Kala Amb, Panipat' },
  { id: 'panipat-museum', name: 'Panipat Museum', category: 'other', lat: 29.4150, lng: 76.9850, address: 'Binjhol, Panipat' },
];

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number) {
  return deg * (Math.PI / 180);
}
