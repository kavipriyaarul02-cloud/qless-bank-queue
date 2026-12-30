import type { AreaLocation, Bank, Branch } from './types';

interface CitySpec {
  city: string;
  areas: string[];
  popularAreas?: string[];
}

interface StateSpec {
  state: string;
  code: string;
  cities: CitySpec[];
}

/**
 * All 28 Indian States + 8 Union Territories (36 total).
 * Tamil Nadu is listed first with all 38 official districts.
 */
const INDIA_SPECS: StateSpec[] = [
  {
    state: 'Tamil Nadu',
    code: 'tn',
    cities: [
      {
        city: 'Chennai',
        areas: ['T. Nagar', 'Anna Nagar', 'Velachery', 'Adyar', 'Tambaram'],
        popularAreas: ['T. Nagar', 'Anna Nagar', 'Velachery', 'Adyar', 'Tambaram'],
      },
      {
        city: 'Coimbatore',
        areas: ['RS Puram', 'Gandhipuram'],
        popularAreas: ['RS Puram', 'Gandhipuram'],
      },
      {
        city: 'Madurai',
        areas: ['Anna Nagar', 'KK Nagar'],
        popularAreas: ['Anna Nagar', 'KK Nagar'],
      },
      { city: 'Ariyalur', areas: ['Ariyalur Town'] },
      { city: 'Chengalpattu', areas: ['Chengalpattu Town', 'Chromepet'] },
      { city: 'Cuddalore', areas: ['Cuddalore Town'] },
      { city: 'Dharmapuri', areas: ['Dharmapuri Town'] },
      { city: 'Dindigul', areas: ['Dindigul Town'] },
      { city: 'Erode', areas: ['Perundurai Road'] },
      { city: 'Kallakurichi', areas: ['Kallakurichi Town'] },
      { city: 'Kanchipuram', areas: ['Gandhi Road'] },
      { city: 'Kanyakumari', areas: ['Nagercoil'] },
      { city: 'Karur', areas: ['Karur Town'] },
      { city: 'Krishnagiri', areas: ['Hosur Road'] },
      { city: 'Mayiladuthurai', areas: ['Mayiladuthurai Town'] },
      { city: 'Nagapattinam', areas: ['Nagapattinam Town'] },
      { city: 'Namakkal', areas: ['Namakkal Town'] },
      { city: 'Nilgiris', areas: ['Udhagamandalam (Ooty)'] },
      { city: 'Perambalur', areas: ['Perambalur Town'] },
      { city: 'Pudukkottai', areas: ['Pudukkottai Town'] },
      { city: 'Ramanathapuram', areas: ['Ramanathapuram Town'] },
      { city: 'Ranipet', areas: ['Ranipet Town'] },
      { city: 'Salem', areas: ['Five Roads'] },
      { city: 'Sivaganga', areas: ['Sivaganga Town'] },
      { city: 'Tenkasi', areas: ['Tenkasi Town'] },
      { city: 'Thanjavur', areas: ['Medical College Road'] },
      { city: 'Theni', areas: ['Theni Town'] },
      { city: 'Thoothukudi', areas: ['Palayamkottai Road'] },
      { city: 'Tiruchirappalli', areas: ['Thillai Nagar'] },
      { city: 'Tirunelveli', areas: ['Vannarpettai'] },
      { city: 'Tirupattur', areas: ['Tirupattur Town'] },
      { city: 'Tiruppur', areas: ['Avinashi Road'] },
      { city: 'Tiruvallur', areas: ['Tiruvallur Town'] },
      { city: 'Tiruvannamalai', areas: ['Tiruvannamalai Town'] },
      { city: 'Tiruvarur', areas: ['Tiruvarur Town'] },
      { city: 'Vellore', areas: ['Katpadi'] },
      { city: 'Viluppuram', areas: ['Viluppuram Town'] },
      { city: 'Virudhunagar', areas: ['Virudhunagar Town'] },
    ],
  },
  {
    state: 'Andhra Pradesh',
    code: 'ap',
    cities: [
      { city: 'Visakhapatnam', areas: ['MVP Colony'] },
      { city: 'Vijayawada', areas: ['Benz Circle'] },
      { city: 'Tirupati', areas: ['Korlagunta'] },
    ],
  },
  {
    state: 'Arunachal Pradesh',
    code: 'ar',
    cities: [
      { city: 'Itanagar', areas: ['Naharlagun'] },
      { city: 'Tawang', areas: ['Tawang Bazaar'] },
    ],
  },
  {
    state: 'Assam',
    code: 'as',
    cities: [
      { city: 'Guwahati', areas: ['GS Road'] },
      { city: 'Silchar', areas: ['Club Road'] },
      { city: 'Dibrugarh', areas: ['Thana Chariali'] },
    ],
  },
  {
    state: 'Bihar',
    code: 'br',
    cities: [
      { city: 'Patna', areas: ['Boring Road'] },
      { city: 'Gaya', areas: ['Civil Lines'] },
      { city: 'Muzaffarpur', areas: ['Mithanpura'] },
    ],
  },
  {
    state: 'Chhattisgarh',
    code: 'cg',
    cities: [
      { city: 'Raipur', areas: ['Pandri'] },
      { city: 'Bilaspur', areas: ['Civil Lines'] },
      { city: 'Bhilai', areas: ['Civic Centre'] },
    ],
  },
  {
    state: 'Goa',
    code: 'ga',
    cities: [
      { city: 'Panaji', areas: ['Miramar'] },
      { city: 'Margao', areas: ['Pajifond'] },
    ],
  },
  {
    state: 'Gujarat',
    code: 'gj',
    cities: [
      { city: 'Ahmedabad', areas: ['Navrangpura'] },
      { city: 'Surat', areas: ['Adajan'] },
      { city: 'Vadodara', areas: ['Alkapuri'] },
    ],
  },
  {
    state: 'Haryana',
    code: 'hr',
    cities: [
      { city: 'Gurugram', areas: ['Cyber Hub'] },
      { city: 'Faridabad', areas: ['Sector 15'] },
      { city: 'Ambala', areas: ['Ambala Cantt'] },
    ],
  },
  {
    state: 'Himachal Pradesh',
    code: 'hp',
    cities: [
      { city: 'Shimla', areas: ['Mall Road'] },
      { city: 'Dharamshala', areas: ['Kotwali Bazaar'] },
    ],
  },
  {
    state: 'Jharkhand',
    code: 'jh',
    cities: [
      { city: 'Ranchi', areas: ['Main Road'] },
      { city: 'Jamshedpur', areas: ['Bistupur'] },
      { city: 'Dhanbad', areas: ['Bank More'] },
    ],
  },
  {
    state: 'Karnataka',
    code: 'ka',
    cities: [
      { city: 'Bengaluru', areas: ['Indiranagar', 'Koramangala'], popularAreas: ['Indiranagar'] },
      { city: 'Mysuru', areas: ['Saraswathipuram'] },
      { city: 'Mangaluru', areas: ['Hampankatta'] },
    ],
  },
  {
    state: 'Kerala',
    code: 'kl',
    cities: [
      { city: 'Kochi', areas: ['MG Road'] },
      { city: 'Thiruvananthapuram', areas: ['Pattom'] },
      { city: 'Kozhikode', areas: ['Mavoor Road'] },
    ],
  },
  {
    state: 'Madhya Pradesh',
    code: 'mp',
    cities: [
      { city: 'Indore', areas: ['Vijay Nagar'] },
      { city: 'Bhopal', areas: ['MP Nagar'] },
      { city: 'Jabalpur', areas: ['Civil Lines'] },
    ],
  },
  {
    state: 'Maharashtra',
    code: 'mh',
    cities: [
      { city: 'Mumbai', areas: ['Andheri West', 'Bandra East'], popularAreas: ['Andheri West'] },
      { city: 'Pune', areas: ['Kothrud', 'Shivajinagar'] },
      { city: 'Nagpur', areas: ['Dharampeth'] },
    ],
  },
  {
    state: 'Manipur',
    code: 'mn',
    cities: [
      { city: 'Imphal', areas: ['Thangal Bazaar'] },
      { city: 'Churachandpur', areas: ['Town Centre'] },
    ],
  },
  {
    state: 'Meghalaya',
    code: 'ml',
    cities: [
      { city: 'Shillong', areas: ['Police Bazaar'] },
      { city: 'Tura', areas: ['Hawakhana'] },
    ],
  },
  {
    state: 'Mizoram',
    code: 'mz',
    cities: [
      { city: 'Aizawl', areas: ['Dawrpui'] },
      { city: 'Lunglei', areas: ['Chanmari'] },
    ],
  },
  {
    state: 'Nagaland',
    code: 'nl',
    cities: [
      { city: 'Kohima', areas: ['PR Hill'] },
      { city: 'Dimapur', areas: ['Circular Road'] },
    ],
  },
  {
    state: 'Odisha',
    code: 'od',
    cities: [
      { city: 'Bhubaneswar', areas: ['Saheed Nagar'] },
      { city: 'Cuttack', areas: ['Link Road'] },
      { city: 'Rourkela', areas: ['Civil Township'] },
    ],
  },
  {
    state: 'Punjab',
    code: 'pb',
    cities: [
      { city: 'Ludhiana', areas: ['Model Town'] },
      { city: 'Amritsar', areas: ['Ranjit Avenue'] },
      { city: 'Jalandhar', areas: ['Civil Lines'] },
    ],
  },
  {
    state: 'Rajasthan',
    code: 'rj',
    cities: [
      { city: 'Jaipur', areas: ['Malviya Nagar'] },
      { city: 'Jodhpur', areas: ['Sardarpura'] },
      { city: 'Udaipur', areas: ['Hiran Magri'] },
    ],
  },
  {
    state: 'Sikkim',
    code: 'sk',
    cities: [
      { city: 'Gangtok', areas: ['MG Marg'] },
      { city: 'Namchi', areas: ['Central Park'] },
    ],
  },
  {
    state: 'Telangana',
    code: 'ts',
    cities: [
      { city: 'Hyderabad', areas: ['Hitech City', 'Banjara Hills'] },
      { city: 'Warangal', areas: ['Hanamkonda'] },
    ],
  },
  {
    state: 'Tripura',
    code: 'tr',
    cities: [
      { city: 'Agartala', areas: ['Kaman Chowmuhani'] },
      { city: 'Udaipur', areas: ['Central Road'] },
    ],
  },
  {
    state: 'Uttar Pradesh',
    code: 'up',
    cities: [
      { city: 'Lucknow', areas: ['Gomti Nagar'] },
      { city: 'Noida', areas: ['Sector 18'] },
      { city: 'Varanasi', areas: ['Sigra'] },
      { city: 'Kanpur', areas: ['Swaroop Nagar'] },
    ],
  },
  {
    state: 'Uttarakhand',
    code: 'uk',
    cities: [
      { city: 'Dehradun', areas: ['Rajpur Road'] },
      { city: 'Haridwar', areas: ['Ranipur More'] },
    ],
  },
  {
    state: 'West Bengal',
    code: 'wb',
    cities: [
      { city: 'Kolkata', areas: ['Salt Lake', 'Park Street'] },
      { city: 'Siliguri', areas: ['Sevoke Road'] },
    ],
  },
  // 8 Union Territories
  {
    state: 'Andaman and Nicobar Islands',
    code: 'an',
    cities: [{ city: 'Sri Vijaya Puram (Port Blair)', areas: ['Aberdeen Bazaar'] }],
  },
  {
    state: 'Chandigarh',
    code: 'ch',
    cities: [{ city: 'Chandigarh', areas: ['Sector 17'] }],
  },
  {
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    code: 'dn',
    cities: [
      { city: 'Daman', areas: ['Nani Daman'] },
      { city: 'Silvassa', areas: ['Kilvani Road'] },
    ],
  },
  {
    state: 'Delhi',
    code: 'dl',
    cities: [
      { city: 'New Delhi', areas: ['Connaught Place', 'Saket'] },
      { city: 'Dwarka', areas: ['Sector 10'] },
    ],
  },
  {
    state: 'Jammu and Kashmir',
    code: 'jk',
    cities: [
      { city: 'Srinagar', areas: ['Lal Chowk'] },
      { city: 'Jammu', areas: ['Gandhi Nagar'] },
    ],
  },
  {
    state: 'Ladakh',
    code: 'la',
    cities: [
      { city: 'Leh', areas: ['Main Bazaar'] },
      { city: 'Kargil', areas: ['Lal Chowk Kargil'] },
    ],
  },
  {
    state: 'Lakshadweep',
    code: 'ld',
    cities: [{ city: 'Kavaratti', areas: ['Town Centre'] }],
  },
  {
    state: 'Puducherry',
    code: 'py',
    cities: [
      { city: 'Puducherry', areas: ['White Town'] },
      { city: 'Karaikal', areas: ['Bharathiar Road'] },
    ],
  },
];

// Keep legacy IDs for existing seeded tokens, counters, and staff logins.
const LEGACY_LOCATION_IDS: Record<string, string> = {
  'Maharashtra|Mumbai|Andheri West': 'loc-andheri',
  'Maharashtra|Mumbai|Bandra East': 'loc-bandra',
  'Maharashtra|Pune|Kothrud': 'loc-kothrud',
  'Maharashtra|Pune|Shivajinagar': 'loc-shivaji',
  'Karnataka|Bengaluru|Indiranagar': 'loc-indira',
  'Karnataka|Bengaluru|Koramangala': 'loc-kora',
};

const LEGACY_BRANCH_IDS: Record<string, string> = {
  'bnb|loc-andheri': 'br-bnb-andheri',
  'bnb|loc-bandra': 'br-bnb-bandra',
  'bnb|loc-kothrud': 'br-bnb-kothrud',
  'bnb|loc-indira': 'br-bnb-indira',
  'stb|loc-bandra': 'br-stb-bandra',
  'stb|loc-andheri': 'br-stb-andheri',
  'stb|loc-kora': 'br-stb-kora',
  'ncb|loc-andheri': 'br-ncb-andheri',
  'ncb|loc-shivaji': 'br-ncb-shivaji',
  'kgb|loc-indira': 'br-kgb-indira',
  'kgb|loc-kothrud': 'br-kgb-kothrud',
};

const BANK_HOURS: Record<string, string> = {
  bnb: '10:00 AM – 4:00 PM',
  stb: '10:00 AM – 4:00 PM',
  kgb: '10:00 AM – 4:00 PM',
  ncb: '10:00 AM – 3:30 PM',
  bob: '10:00 AM – 4:00 PM',
  pnb: '10:00 AM – 4:00 PM',
  ubi: '10:00 AM – 4:00 PM',
  hdfc: '9:30 AM – 4:30 PM',
  icici: '9:30 AM – 4:30 PM',
  axis: '9:30 AM – 4:30 PM',
};

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const CHENNAI_TNAGAR_BNB_BRANCH_ID = 'br-bnb-tn-chennai-t-nagar';

export function generateIndiaLocationsAndBranches(banks: Bank[]): {
  locations: AreaLocation[];
  branches: Branch[];
} {
  const locations: AreaLocation[] = [];
  const branches: Branch[] = [];
  let branchCounter = 1;

  for (const stateSpec of INDIA_SPECS) {
    for (const citySpec of stateSpec.cities) {
      for (const areaName of citySpec.areas) {
        const legacyKey = `${stateSpec.state}|${citySpec.city}|${areaName}`;
        const locationId =
          LEGACY_LOCATION_IDS[legacyKey] ??
          `loc-${stateSpec.code}-${slug(citySpec.city)}-${slug(areaName)}`;

        locations.push({
          id: locationId,
          state: stateSpec.state,
          city: citySpec.city,
          area: areaName,
          popular: citySpec.popularAreas?.includes(areaName) ?? false,
        });

        for (let bi = 0; bi < banks.length; bi++) {
          const bank = banks[bi];
          const legacyBrKey = `${bank.id}|${locationId}`;
          const branchId =
            LEGACY_BRANCH_IDS[legacyBrKey] ??
            `br-${bank.id}-${stateSpec.code}-${slug(citySpec.city)}-${slug(areaName)}`;

          const dist = Number((0.6 + ((branchCounter + bi * 3) % 24) * 0.1).toFixed(1));
          const demoCode = `${bank.code}D${String(branchCounter).padStart(6, '0')}`;

          branches.push({
            id: branchId,
            bankId: bank.id,
            locationId,
            name: `${bank.code} ${areaName} Branch`,
            address: `${areaName}, ${citySpec.city}, ${stateSpec.state} (Demo Data)`,
            hours: BANK_HOURS[bank.id] ?? '9:30 AM – 4:00 PM',
            ifscDemo: demoCode,
            distanceKm: dist,
          });
          branchCounter += 1;
        }
      }
    }
  }

  return { locations, branches };
}
