export type Vehicle = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  year: number;
  power: string;
  price: number;
  priceLabel: string;
  condition: 'New' | 'Pre-Owned';
  image: string;
  mileage: string;
  transmission: string;
  description: string;
};

export const vehicles: Vehicle[] = [
  { slug: 'innova-venturer', name: 'INNOVA VENTURER', brand: 'TOYOTA', category: 'MPV', year: 2021, power: '170 PS', price: 450000000, priceLabel: 'Rp 450.000.000', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1617469767053-d3b523a0b982?auto=format&fit=crop&w=1800&q=90', mileage: '32.000 km', transmission: 'Automatic', description: 'A refined family MPV combining comfort, practicality, and confident road presence.' },
  { slug: 'innova-reborn-25g', name: 'INNOVA REBORN 2.5 G', brand: 'TOYOTA', category: 'MPV', year: 2015, power: '102 PS', price: 280000000, priceLabel: 'Rp 280.000.000', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1800&q=90', mileage: '78.000 km', transmission: 'Automatic', description: 'A dependable and spacious MPV, selected for everyday versatility.' },
  { slug: 'porsche-911-carrera-gts', name: '911 CARRERA GTS', brand: 'PORSCHE', category: 'Sports Car', year: 2025, power: '541 PS', price: 5900000000, priceLabel: 'Rp 5,9 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1503376780353-7e669276b70?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'PDK', description: 'A focused expression of performance, precision, and unmistakable Porsche character.' },
  { slug: 'bmw-118i-f40', name: '118i F40', brand: 'BMW', category: 'Hatchback', year: 2022, power: '140 PS', price: 650000000, priceLabel: 'Rp 650.000.000', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1800&q=90', mileage: '18.000 km', transmission: 'Automatic', description: 'Compact premium design with a dynamic character for urban driving.' },
  { slug: 'mercedes-amg-g63', name: 'AMG G 63', brand: 'MERCEDES-AMG', category: 'SUV', year: 2024, power: '585 PS', price: 8500000000, priceLabel: 'Rp 8,5 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'AMG SPEEDSHIFT', description: 'Iconic off-road proportions meet handcrafted luxury and formidable performance.' },
  { slug: 'bmw-m4-competition', name: 'M4 COMPETITION', brand: 'BMW', category: 'Coupe', year: 2024, power: '510 PS', price: 2800000000, priceLabel: 'Rp 2,8 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'Motorsport-inspired performance with unmistakable coupe proportions.' },
  { slug: 'mercedes-amg-gt', name: 'AMG GT', brand: 'MERCEDES-BENZ', category: 'Grand Tourer', year: 2024, power: '585 PS', price: 5900000000, priceLabel: 'Rp 5,9 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'A grand touring silhouette with a powerful, driver-focused character.' },
  { slug: 'toyota-gr-supra', name: 'GR SUPRA', brand: 'TOYOTA', category: 'Sports Car', year: 2024, power: '387 PS', price: 2200000000, priceLabel: 'Rp 2,2 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'A distinctive sports coupe built around balance, agility, and driver engagement.' },
  { slug: 'range-rover-sport', name: 'RANGE ROVER SPORT', brand: 'LAND ROVER', category: 'SUV', year: 2024, power: '400 PS', price: 3800000000, priceLabel: 'Rp 3,8 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'Modern luxury SUV presence with a confident and composed character.' },
  { slug: 'lexus-lm-350h', name: 'LM 350h', brand: 'LEXUS', category: 'MPV', year: 2024, power: '250 PS', price: 3500000000, priceLabel: 'Rp 3,5 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'An elevated passenger experience shaped around quiet comfort and craftsmanship.' },
  { slug: 'ferrari-roma', name: 'ROMA', brand: 'FERRARI', category: 'Grand Tourer', year: 2023, power: '620 PS', price: 7500000000, priceLabel: 'Rp 7,5 Miliar', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1592198084033-aece902d1aad?auto=format&fit=crop&w=1800&q=90', mileage: '4.500 km', transmission: 'Automatic', description: 'Elegant grand touring design paired with the unmistakable spirit of Ferrari.' },
  { slug: 'lamborghini-huracan-evo', name: 'HURACÁN EVO', brand: 'LAMBORGHINI', category: 'Supercar', year: 2022, power: '640 PS', price: 9500000000, priceLabel: 'Rp 9,5 Miliar', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1800&q=90', mileage: '6.000 km', transmission: 'Automatic', description: 'A dramatic supercar with sculpted design and an unmistakable presence.' },
  { slug: 'porsche-cayenne-gts', name: 'CAYENNE GTS', brand: 'PORSCHE', category: 'SUV', year: 2024, power: '500 PS', price: 3900000000, priceLabel: 'Rp 3,9 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'Sports-car DNA translated into a versatile and performance-oriented SUV.' },
  { slug: 'mercedes-s-class', name: 'S-CLASS', brand: 'MERCEDES-BENZ', category: 'Sedan', year: 2024, power: '367 PS', price: 3200000000, priceLabel: 'Rp 3,2 Miliar', condition: 'New', image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1800&q=90', mileage: 'New', transmission: 'Automatic', description: 'A flagship sedan defined by comfort, technology, and understated prestige.' },
  { slug: 'bmw-m5-competition', name: 'M5 COMPETITION', brand: 'BMW', category: 'Sedan', year: 2023, power: '625 PS', price: 3100000000, priceLabel: 'Rp 3,1 Miliar', condition: 'Pre-Owned', image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1800&q=90', mileage: '9.000 km', transmission: 'Automatic', description: 'A high-performance executive sedan balancing refinement and track-bred capability.' },
];

export const formatPrice = (value: number) => `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
