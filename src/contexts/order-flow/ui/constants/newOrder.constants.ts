import type { HQOrderFormValues } from "@contexts/order-flow/domain/schemas/HQOrderForm";
import type { PartnerOrderFormValues } from "@contexts/order-flow/domain/schemas/PartnerOrderForm";

const emptyContactWithAddress = {
  id: null,
  photo: null,
  name: "",
  company: "",
  email: null,
  phone: "",
  secondaryPhone: "",
  address: {
    country: "MX",
    address1: "",
    address2: "",
    zip: "",
    province: "",
    city: "",
    reference: "",
    geolocation: { latitude: 0, longitude: 0, placeId: null },
  },
  save: false,
} as const;

const baseDefaults = {
  orderData: {
    orderNumber: "",
    partnerOrderNumber: "",
    consolidationId: null,
  },
  sender: { ...emptyContactWithAddress },
  recipient: { ...emptyContactWithAddress },
  emptyBoxDelivery: false,
  homePickup: false,
  customerSignature: null,
  notes: "",
  shippingService: {
    currency: "USD",
    costBreakdownCurrency: "USD",
    costBreakdown: {
      insurance: "",
      tools: "",
      additionalCost: "",
      wrap: "",
      tape: "",
    },
    discount: {
      amount: "",
      currency: "USD",
      concept: "",
    },
  },
} as const;

export const hqOrderDefaultValues: HQOrderFormValues = {
  ...baseDefaults,
  orderType: "HQ",
  package: {
    productSearch: "",
    boxId: "",
    ownership: "CUSTOMER",
    packageType: "",
    length: "",
    width: "",
    height: "",
    dimensionUnit: "in",
    weight: "",
    weightUnit: "lb",
    productType: "",
    savePackage: false,
    consignmentNoteClassCode: "",
    consignmentNotePackagingCode: "",
    photos: [],
  },
  shippingService: {
    ...baseDefaults.shippingService,
    selectedRate: null,
    tariff: null,
    shippingMode: "GROUND",
  },
};

export const partnerOrderDefaultValues: PartnerOrderFormValues = {
  ...baseDefaults,
  orderType: "PARTNER",
  partnerSale: {
    amount: "",
    currency: "USD",
    costBreakdown: {
      insurance: "",
      tools: "",
      additionalCost: "",
      wrap: "",
      tape: "",
    },
    discount: { amount: "", concept: "" },
  },
  package: {
    boxId: "",
    ownership: "CUSTOMER",
    packageType: "",
    length: "",
    width: "",
    height: "",
    dimensionUnit: "in",
    // Vacío a propósito: no toda tienda socia tiene balanza. Si se llena, la
    // cotización suma los servicios que cobran por peso.
    weight: "",
    weightUnit: "lb",
    // No se cargan desde acá; están para no perder las de HQ al editar.
    photos: [],
  },
};
