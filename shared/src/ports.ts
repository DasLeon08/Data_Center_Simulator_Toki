// The ports of the data center ship. Cheap power is often far away or hot.
export interface Port { id: string; /** Latitude and longitude, on the water in front of the port. */ at: [number, number]; /** Warmer or colder than the headquarters. */ dt: number; /** Power price compared with the headquarters. */ price: number; /** Harbour fee per day. */ fee: number }
export const PORTS: Port[] = [
  { id: 'hamburg', at: [55.6, 7.4], dt: -2, price: 1.1, fee: 900 },
  { id: 'lissabon', at: [38.5, -9.8], dt: 4, price: 0.95, fee: 700 },
  { id: 'halifax', at: [44.2, -63.2], dt: -4, price: 0.75, fee: 600 },
  { id: 'panama', at: [8.4, -79.4], dt: 10, price: 0.9, fee: 1200 },
  { id: 'recife', at: [-8.2, -34], dt: 9, price: 0.7, fee: 400 },
  { id: 'kapstadt', at: [-34.8, 18], dt: 3, price: 0.85, fee: 500 },
  { id: 'mombasa', at: [-4.4, 40.6], dt: 10, price: 0.65, fee: 350 },
  { id: 'mumbai', at: [18.6, 71.8], dt: 11, price: 0.6, fee: 450 },
  { id: 'busan', at: [34.4, 128.8], dt: 0, price: 0.95, fee: 800 },
  { id: 'perth', at: [-32, 114.8], dt: 6, price: 0.8, fee: 500 },
  { id: 'honolulu', at: [20.8, -158.4], dt: 8, price: 1.2, fee: 700 },
];
