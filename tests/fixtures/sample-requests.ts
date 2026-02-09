import { ShipmentRequest } from '../../src/domain/models';

export const validShipmentRequest: ShipmentRequest = {
  origin: {
    name: 'John Doe',
    company: 'Acme Corp',
    street1: '123 Main St',
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US',
    phone: '555-1234',
  },
  destination: {
    name: 'Jane Smith',
    company: 'Tech Inc',
    street1: '456 Oak Ave',
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US',
    phone: '555-5678',
  },
  packages: [
    {
      weight: 5,
      weightUnit: 'lb',
      length: 10,
      width: 8,
      height: 6,
      dimensionUnit: 'in',
    },
  ],
  serviceLevel: 'GROUND',
  referenceNumber: 'TEST-001',
};

export const internationalShipmentRequest: ShipmentRequest = {
  origin: {
    street1: '123 Main St',
    city: 'New York',
    state: 'NY',
    postalCode: '10001',
    country: 'US',
  },
  destination: {
    street1: '10 Downing Street',
    city: 'London',
    postalCode: 'SW1A 2AA',
    country: 'GB',
  },
  packages: [
    {
      weight: 2,
      weightUnit: 'kg',
      length: 30,
      width: 20,
      height: 15,
      dimensionUnit: 'cm',
    },
  ],
  serviceLevel: 'INTERNATIONAL',
};

export const multiPackageRequest: ShipmentRequest = {
  origin: {
    street1: '789 Commerce Blvd',
    city: 'Chicago',
    state: 'IL',
    postalCode: '60601',
    country: 'US',
  },
  destination: {
    street1: '321 Business Park',
    city: 'Austin',
    state: 'TX',
    postalCode: '78701',
    country: 'US',
  },
  packages: [
    {
      weight: 3,
      weightUnit: 'lb',
      length: 12,
      width: 10,
      height: 8,
      dimensionUnit: 'in',
    },
    {
      weight: 7,
      weightUnit: 'lb',
      length: 15,
      width: 12,
      height: 10,
      dimensionUnit: 'in',
    },
  ],
};

export const invalidShipmentRequest = {
  origin: {
    street1: '123 Main St',
    // Missing required fields
    city: '',
    postalCode: '',
    country: '',
  },
  destination: {
    street1: '456 Oak Ave',
    city: 'Los Angeles',
    state: 'CA',
    postalCode: '90001',
    country: 'US',
  },
  packages: [], // Empty packages array
};
