import z from "zod";

export const PERMISSIONS = [
  // Orders
  "CAN_LIST_ORDERS",
  "CAN_LIST_ALL_ORDERS",
  "CAN_VIEW_PARTNER_ORDERS",
  "CAN_CREATE_PARTNER_ORDERS",
  "CAN_EDIT_PARTNER_ORDERS",
  "CAN_DELETE_PARTNER_ORDERS",
  "CAN_VIEW_HQ_ORDERS",
  "CAN_CREATE_HQ_ORDERS",
  "CAN_EDIT_HQ_ORDERS",
  "CAN_DELETE_HQ_ORDERS",
  // Override the tariff zone (defaults to the store's zone) when quoting an order.
  "CAN_CHANGE_ORDER_ZONE",
  // Create/edit orders on behalf of a store other than the user's own.
  "CAN_CHANGE_ORDER_STORE",

  // Order details
  "CAN_VIEW_ORDER_FINANCIALS",
  // Grupos de datos que el front muestra u oculta (la API todavía no los filtra).
  "CAN_VIEW_ORDER_CUSTOMER_DATA",
  "CAN_VIEW_ORDER_SHIPPING_DATA",
  "CAN_VIEW_ORDER_CREATOR",
  "CAN_VIEW_ORDER_REFERENCES",

  // Customers
  "CAN_LIST_CUSTOMERS",
  "CAN_LIST_ALL_CUSTOMERS",
  "CAN_VIEW_CUSTOMERS",
  "CAN_CREATE_CUSTOMERS",
  "CAN_EDIT_CUSTOMERS",
  "CAN_DELETE_CUSTOMERS",
  "CAN_PROVISION_CUSTOMER_ACCESS",

  // Users
  "CAN_LIST_USERS",
  "CAN_VIEW_USERS",
  "CAN_CREATE_USERS",
  "CAN_EDIT_USERS",
  "CAN_DELETE_USERS",

  // Stores
  "CAN_LIST_STORES",
  "CAN_VIEW_STORES",
  "CAN_CREATE_STORES",
  "CAN_EDIT_STORES",
  "CAN_DELETE_STORES",

  // Boxes
  "CAN_LIST_BOXES",
  "CAN_LIST_ALL_BOXES",
  "CAN_VIEW_BOXES",
  "CAN_CREATE_BOXES",
  "CAN_EDIT_BOXES",
  "CAN_DELETE_BOXES",
  "CAN_SELL_BOXES",
  "CAN_LIST_BOX_SALES",
  "CAN_LIST_ALL_BOX_SALES",

  // Warehouse
  "CAN_LIST_PACKAGES",
  "CAN_VIEW_PACKAGES",
  "CAN_VIEW_PACKAGE_RECEIPT",
  "CAN_CREATE_PACKAGES",
  "CAN_EDIT_PACKAGES",
  "CAN_DELETE_PACKAGES",
  "CAN_VIEW_OWN_PACKAGES",

  // Shipping
  "CAN_LIST_SHIPMENTS",
  "CAN_FULFILL_SHIPMENTS",
  "CAN_VIEW_SHIPMENT_RATES",
  "CAN_SELECT_SHIPMENT_PROVIDER",
  "CAN_VIEW_SHIPMENT_LABEL",
  "CAN_CANCEL_SHIPMENTS",
  // Registrar eventos del recorrido e incidencias, incluidos los que el
  // conductor no pudo marcar. Aparte de CAN_EDIT_ROUTES: planear una ruta es
  // rutina, escribir lo que le pasó a un paquete no.
  "CAN_RECORD_SHIPMENT_EVENTS",

  // Routes
  "CAN_LIST_ROUTES",
  "CAN_VIEW_ROUTES",
  "CAN_CREATE_ROUTES",
  "CAN_EDIT_ROUTES",
  // Cancelar deja el registro con estatus CANCELLED; eliminar lo borra.
  "CAN_CANCEL_ROUTES",
  "CAN_DELETE_ROUTES",
  "CAN_LIST_ALL_ROUTE_ORDERS",

  // Drivers
  "CAN_LIST_DRIVERS",
  "CAN_CREATE_DRIVERS",
  "CAN_EDIT_DRIVERS",

  // Consolidados (embarques de tráiler)
  "CAN_LIST_CONSOLIDATIONS",
  "CAN_VIEW_CONSOLIDATIONS",
  "CAN_CREATE_CONSOLIDATIONS",
  "CAN_EDIT_CONSOLIDATIONS",
  "CAN_DELETE_CONSOLIDATIONS",
  "CAN_MANAGE_CONSOLIDATION_PACKAGES",
  "CAN_ADVANCE_CONSOLIDATION_STAGE",
  "CAN_VERIFY_CONSOLIDATION_ORDERS",

  // Tráilers (catálogo de flota usado por Consolidados)
  "CAN_LIST_TRAILERS",
  "CAN_CREATE_TRAILERS",
  "CAN_EDIT_TRAILERS",

  // Tariffs
  "CAN_LIST_TARIFFS",
  "CAN_VIEW_TARIFFS",
  "CAN_CREATE_TARIFFS",
  "CAN_EDIT_TARIFFS",
  "CAN_DELETE_TARIFFS",

  // Zones
  "CAN_LIST_ZONES",
  "CAN_VIEW_ZONES",
  "CAN_CREATE_ZONES",
  "CAN_EDIT_ZONES",
  "CAN_DELETE_ZONES",

  // Settings
  "CAN_VIEW_SETTINGS",
  "CAN_EDIT_SETTINGS",

  // Notifications
  "CAN_LIST_NOTIFICATIONS",
  "CAN_LIST_ALL_NOTIFICATIONS",

  // Reports (per resource)
  "CAN_VIEW_ORDER_REPORTS",
  "CAN_VIEW_CUSTOMER_REPORTS",
  "CAN_VIEW_BOX_REPORTS",
  "CAN_VIEW_BOX_SALE_REPORTS",
  "CAN_VIEW_PACKAGE_REPORTS",
  "CAN_VIEW_USER_REPORTS",
  "CAN_VIEW_STORE_REPORTS",
  "CAN_VIEW_TARIFF_REPORTS",
  "CAN_VIEW_ZONE_REPORTS",
] as const;

const permissionSchema = z.enum(PERMISSIONS);

export type Permission = z.infer<typeof permissionSchema>;

const isPermission = (value: string): value is Permission =>
  permissionSchema.safeParse(value).success;

/**
 * El rol tal como llega del back. Un permiso que ya no existe se descarta en
 * vez de invalidar al usuario entero: renombrar uno hacía fallar
 * `/user/current` y dejaba a la persona sin poder entrar.
 */
export const userRoleSchema = z.object({
  name: z.string(),
  permissions: z
    .array(z.string())
    .transform((permissions) => permissions.filter(isPermission)),
});

/** El rol que se manda a guardar: estricto, igual que en el back. */
export const userRoleInputSchema = z.object({
  name: z.string(),
  permissions: z.array(permissionSchema),
});

export type UserRolePrimitives = z.infer<typeof userRoleSchema>;
