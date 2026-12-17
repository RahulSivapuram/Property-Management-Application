export const environment = {
  BUSINESS: {
    name: 'Sunrise Properties',
    product: 'Sunrise PM',
    currency: 'INR',
    currencySymbol: '₹',
    address: 'Plot 21, Road No. 36, Jubilee Hills, Hyderabad',
    gstin: '36AAJCS1234K1ZS',
  },

  // webserviceurl: 'http://127.0.0.1:8000/api/v1/',

  webserviceurl: 'https://pma-api-jbf0.onrender.com/api/v1/',

  buildingConfig: {
    types: ['Residential', 'Commercial', 'mixed_use'] as const,
    themes: ['pink', 'blue', 'orange', 'purple'] as const,
    amenities: [
      'Parking',
      'Lift',
      'Security',
      'CCTV',
      'Power backup',
      'Gym',
      'Swimming pool',
      'Visitor parking',
      'Water purifier',
    ] as const,
    floors: { min: 0, max: 100 },
  },

  idleTime: 10 * 60 * 1000,
};
