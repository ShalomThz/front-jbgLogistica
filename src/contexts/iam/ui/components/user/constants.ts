import type { LucideIcon } from "lucide-react";
import {
  ShoppingCart,
  Users,
  Package,
  Warehouse,
  DollarSign,
  MapPin,
  Truck,
  Route,
  IdCard,
  Container,
  Store,
  UserCog,
  Settings,
  Bell,
  BarChart3,
} from "lucide-react";
import {
  PERMISSIONS,
  type Permission,
} from "../../../domain/schemas/user/UserRole";

export const ROLE_PRESETS: { name: string; permissions: Permission[] }[] = [
  { name: "Administrador", permissions: [...PERMISSIONS] },
  {
    name: "Vendedor",
    permissions: [
      "CAN_LIST_ORDERS",
      "CAN_VIEW_PARTNER_ORDERS",
      "CAN_CREATE_PARTNER_ORDERS",
      "CAN_EDIT_PARTNER_ORDERS",
      "CAN_VIEW_ORDER_CUSTOMER_DATA",
      "CAN_VIEW_ORDER_SHIPPING_DATA",
      "CAN_VIEW_ORDER_CREATOR",
      "CAN_VIEW_ORDER_REFERENCES",
      "CAN_LIST_CUSTOMERS",
      "CAN_VIEW_CUSTOMERS",
      "CAN_CREATE_CUSTOMERS",
      "CAN_EDIT_CUSTOMERS",
      "CAN_CREATE_BOXES",
      "CAN_SELL_BOXES",
      "CAN_LIST_BOX_SALES",
    ],
  },
  {
    name: "Bodeguero",
    permissions: [
      "CAN_LIST_PACKAGES",
      "CAN_VIEW_PACKAGES",
      "CAN_VIEW_PACKAGE_RECEIPT",
      "CAN_CREATE_PACKAGES",
      "CAN_EDIT_PACKAGES",
    ],
  },
  {
    name: "Auditor",
    permissions: [
      "CAN_VIEW_ORDER_REPORTS",
      "CAN_VIEW_CUSTOMER_REPORTS",
      "CAN_VIEW_BOX_REPORTS",
      "CAN_VIEW_BOX_SALE_REPORTS",
      "CAN_VIEW_PACKAGE_REPORTS",
      "CAN_VIEW_USER_REPORTS",
      "CAN_VIEW_STORE_REPORTS",
      "CAN_VIEW_TARIFF_REPORTS",
      "CAN_VIEW_ZONE_REPORTS",
    ],
  },
];

export const PERMISSION_LABELS: Record<Permission, string> = {
  // Orders
  CAN_LIST_ORDERS: "Listar órdenes",
  CAN_LIST_ALL_ORDERS: "Listar todas las órdenes",
  CAN_VIEW_PARTNER_ORDERS: "Ver órdenes partner",
  CAN_CREATE_PARTNER_ORDERS: "Crear órdenes partner",
  CAN_EDIT_PARTNER_ORDERS: "Editar órdenes partner",
  CAN_DELETE_PARTNER_ORDERS: "Eliminar órdenes partner",
  CAN_VIEW_HQ_ORDERS: "Ver órdenes JBG",
  CAN_CREATE_HQ_ORDERS: "Crear órdenes JBG",
  CAN_EDIT_HQ_ORDERS: "Editar órdenes JBG",
  CAN_DELETE_HQ_ORDERS: "Eliminar órdenes JBG",
  CAN_CHANGE_ORDER_ZONE: "Cambiar zona de tarifas",
  CAN_CHANGE_ORDER_STORE: "Cambiar tienda de la orden",

  // Order details
  CAN_VIEW_ORDER_FINANCIALS: "Ver costos internos de la orden",
  CAN_VIEW_ORDER_CUSTOMER_DATA: "Ver datos del cliente",
  CAN_VIEW_ORDER_SHIPPING_DATA: "Ver datos de paquetería",
  CAN_VIEW_ORDER_CREATOR: "Ver creador y tienda",
  CAN_VIEW_ORDER_REFERENCES: "Ver referencias",

  // Customers
  CAN_LIST_CUSTOMERS: "Listar clientes",
  CAN_LIST_ALL_CUSTOMERS: "Listar todos los clientes",
  CAN_VIEW_CUSTOMERS: "Ver clientes",
  CAN_CREATE_CUSTOMERS: "Crear clientes",
  CAN_EDIT_CUSTOMERS: "Editar clientes",
  CAN_DELETE_CUSTOMERS: "Eliminar clientes",
  CAN_PROVISION_CUSTOMER_ACCESS: "Provisionar acceso a clientes",

  // Users
  CAN_LIST_USERS: "Listar usuarios",
  CAN_VIEW_USERS: "Ver usuarios",
  CAN_CREATE_USERS: "Crear usuarios",
  CAN_EDIT_USERS: "Editar usuarios",
  CAN_DELETE_USERS: "Eliminar usuarios",

  // Stores
  CAN_LIST_STORES: "Listar tiendas",
  CAN_VIEW_STORES: "Ver tiendas",
  CAN_CREATE_STORES: "Crear tiendas",
  CAN_EDIT_STORES: "Editar tiendas",
  CAN_DELETE_STORES: "Eliminar tiendas",

  // Boxes
  CAN_LIST_BOXES: "Listar cajas",
  CAN_LIST_ALL_BOXES: "Listar cajas de todas las zonas",
  CAN_VIEW_BOXES: "Ver cajas",
  CAN_CREATE_BOXES: "Crear cajas",
  CAN_EDIT_BOXES: "Editar cajas",
  CAN_DELETE_BOXES: "Eliminar cajas",
  CAN_SELL_BOXES: "Vender cajas",
  CAN_LIST_BOX_SALES: "Listar ventas de cajas",
  CAN_LIST_ALL_BOX_SALES: "Listar todas las ventas de cajas",

  // Warehouse
  CAN_LIST_PACKAGES: "Listar paquetes",
  CAN_VIEW_PACKAGES: "Ver paquetes",
  CAN_VIEW_PACKAGE_RECEIPT: "Ver recibo de paquete",
  CAN_CREATE_PACKAGES: "Crear paquetes",
  CAN_EDIT_PACKAGES: "Editar paquetes",
  CAN_DELETE_PACKAGES: "Eliminar paquetes",
  CAN_VIEW_OWN_PACKAGES: "Ver mis paquetes",

  // Shipping
  CAN_LIST_SHIPMENTS: "Listar envíos",
  CAN_FULFILL_SHIPMENTS: "Completar envíos",
  CAN_VIEW_SHIPMENT_RATES: "Ver tarifas de envío",
  CAN_SELECT_SHIPMENT_PROVIDER: "Seleccionar proveedor de envío",
  CAN_VIEW_SHIPMENT_LABEL: "Ver etiqueta de envío",
  CAN_CANCEL_SHIPMENTS: "Cancelar envíos",
  CAN_RECORD_SHIPMENT_EVENTS: "Registrar eventos del rastreo",

  // Routes
  CAN_LIST_ROUTES: "Listar rutas",
  CAN_VIEW_ROUTES: "Ver rutas",
  CAN_CREATE_ROUTES: "Crear rutas",
  CAN_EDIT_ROUTES: "Editar rutas",
  CAN_CANCEL_ROUTES: "Cancelar rutas",
  CAN_DELETE_ROUTES: "Eliminar rutas",
  CAN_LIST_ALL_ROUTE_ORDERS: "Usar órdenes de todas las tiendas en rutas",

  // Drivers
  CAN_LIST_DRIVERS: "Listar conductores",
  CAN_CREATE_DRIVERS: "Crear conductores",
  CAN_EDIT_DRIVERS: "Editar conductores",

  // Tráilers
  CAN_LIST_TRAILERS: "Listar tráilers",
  CAN_CREATE_TRAILERS: "Crear tráilers",
  CAN_EDIT_TRAILERS: "Editar tráilers",

  // Consolidados
  CAN_LIST_CONSOLIDATIONS: "Listar consolidados",
  CAN_VIEW_CONSOLIDATIONS: "Ver detalle",
  CAN_CREATE_CONSOLIDATIONS: "Crear consolidados",
  CAN_EDIT_CONSOLIDATIONS: "Editar consolidados",
  CAN_DELETE_CONSOLIDATIONS: "Eliminar consolidados",
  CAN_MANAGE_CONSOLIDATION_PACKAGES: "Agregar o quitar órdenes",
  CAN_ADVANCE_CONSOLIDATION_STAGE: "Avanzar etapa",
  CAN_VERIFY_CONSOLIDATION_ORDERS: "Verificar órdenes",

  // Tariffs
  CAN_LIST_TARIFFS: "Listar tarifas",
  CAN_VIEW_TARIFFS: "Ver tarifas",
  CAN_CREATE_TARIFFS: "Crear tarifas",
  CAN_EDIT_TARIFFS: "Editar tarifas",
  CAN_DELETE_TARIFFS: "Eliminar tarifas",

  // Zones
  CAN_LIST_ZONES: "Listar zonas",
  CAN_VIEW_ZONES: "Ver zonas",
  CAN_CREATE_ZONES: "Crear zonas",
  CAN_EDIT_ZONES: "Editar zonas",
  CAN_DELETE_ZONES: "Eliminar zonas",

  // Settings
  CAN_VIEW_SETTINGS: "Ver configuración",
  CAN_EDIT_SETTINGS: "Editar configuración",

  // Notifications
  CAN_LIST_NOTIFICATIONS: "Ver notificaciones",
  CAN_LIST_ALL_NOTIFICATIONS: "Ver notificaciones de todas las tiendas",

  // Reports (per resource)
  CAN_VIEW_ORDER_REPORTS: "Ver reportes de órdenes",
  CAN_VIEW_CUSTOMER_REPORTS: "Ver reportes de clientes",
  CAN_VIEW_BOX_REPORTS: "Ver reportes de cajas",
  CAN_VIEW_BOX_SALE_REPORTS: "Ver reportes de ventas de cajas",
  CAN_VIEW_PACKAGE_REPORTS: "Ver reportes de bodega",
  CAN_VIEW_USER_REPORTS: "Ver reportes de usuarios",
  CAN_VIEW_STORE_REPORTS: "Ver reportes de tiendas",
  CAN_VIEW_TARIFF_REPORTS: "Ver reportes de tarifas",
  CAN_VIEW_ZONE_REPORTS: "Ver reportes de zonas",
};

export const PERMISSION_DESCRIPTIONS: Record<Permission, string> = {
  // Orders
  CAN_LIST_ORDERS: "Ver la lista de órdenes de su propia tienda.",
  CAN_LIST_ALL_ORDERS: "Ver la lista de órdenes de todas las tiendas. Requiere listar órdenes.",
  CAN_VIEW_PARTNER_ORDERS: "Abrir el detalle de una orden de agente.",
  CAN_CREATE_PARTNER_ORDERS: "Crear nuevas órdenes de agente con datos básicos de contacto y paquete.",
  CAN_EDIT_PARTNER_ORDERS: "Modificar los datos de una orden de agente existente.",
  CAN_DELETE_PARTNER_ORDERS: "Eliminar permanentemente una orden de agente.",
  CAN_VIEW_HQ_ORDERS: "Abrir el detalle de una orden JBG.",
  CAN_CREATE_HQ_ORDERS: "Crear nuevas órdenes JBG con cotización de envío completa.",
  CAN_EDIT_HQ_ORDERS: "Modificar los datos de una orden JBG y completar ventas de agentes.",
  CAN_DELETE_HQ_ORDERS: "Eliminar permanentemente una orden JBG.",
  CAN_CHANGE_ORDER_ZONE:
    "Al cotizar una orden, usar las tarifas de una zona distinta a la de la tienda seleccionada.",
  CAN_CHANGE_ORDER_STORE:
    "Crear o editar órdenes a nombre de una tienda distinta a la del usuario. Sin él, la tienda de la orden es siempre la propia.",

  // Order details
  CAN_VIEW_ORDER_FINANCIALS:
    "Ver los costos internos de la orden: total de guías, desglose de costos (tarifa, extras, descuento) y costo de la paquetería. El total facturado y el estado del pago siempre son visibles.",
  CAN_VIEW_ORDER_CUSTOMER_DATA:
    "Ver remitente, destinatario y destino de la orden: columnas de la tabla, pestañas Clientes y Ruta del detalle, y Cliente / Destino en consolidados.",
  CAN_VIEW_ORDER_SHIPPING_DATA:
    "Ver la paquetería y el número de rastreo: columnas Compañía y Rastreo, bloque Guía y pestaña Envío del detalle, y Paquetería en consolidados.",
  CAN_VIEW_ORDER_CREATOR:
    "Ver quién creó la orden y su tienda: columna Creado por, tienda en el detalle y Agencia en consolidados.",
  CAN_VIEW_ORDER_REFERENCES:
    "Ver el número de orden y las referencias de JBG y del agente: columnas Ref. JBG y Ref. Agente, bloque Referencias del detalle y Orden en consolidados.",

  // Customers
  CAN_LIST_CUSTOMERS: "Ver la lista de clientes de su propia tienda.",
  CAN_LIST_ALL_CUSTOMERS: "Ver la lista de clientes de todas las tiendas.",
  CAN_VIEW_CUSTOMERS: "Abrir el detalle de un cliente.",
  CAN_CREATE_CUSTOMERS: "Registrar nuevos clientes en el sistema.",
  CAN_EDIT_CUSTOMERS: "Modificar los datos de un cliente existente.",
  CAN_DELETE_CUSTOMERS: "Eliminar permanentemente un cliente.",
  CAN_PROVISION_CUSTOMER_ACCESS: "Crear credenciales de acceso al sistema de bodega para un cliente.",

  // Users
  CAN_LIST_USERS: "Ver la lista de usuarios del sistema.",
  CAN_VIEW_USERS: "Abrir el detalle de un usuario.",
  CAN_CREATE_USERS: "Registrar nuevos usuarios en el sistema.",
  CAN_EDIT_USERS: "Modificar los datos y permisos de un usuario existente.",
  CAN_DELETE_USERS: "Eliminar permanentemente un usuario.",

  // Stores
  CAN_LIST_STORES: "Ver la lista de tiendas registradas.",
  CAN_VIEW_STORES: "Abrir el detalle de una tienda.",
  CAN_CREATE_STORES: "Registrar nuevas tiendas en el sistema.",
  CAN_EDIT_STORES: "Modificar los datos de una tienda existente.",
  CAN_DELETE_STORES: "Eliminar permanentemente una tienda.",

  // Boxes
  CAN_LIST_BOXES: "Ver el inventario de cajas disponibles.",
  CAN_LIST_ALL_BOXES:
    "Elegir cajas de cualquier zona al crear órdenes. Sin este permiso, solo se ofrecen las cajas con tarifa en la zona de la tienda.",
  CAN_VIEW_BOXES: "Abrir el detalle de una caja.",
  CAN_CREATE_BOXES: "Registrar nuevos tipos de cajas en el inventario.",
  CAN_EDIT_BOXES: "Modificar los datos de una caja existente.",
  CAN_DELETE_BOXES: "Eliminar permanentemente un tipo de caja.",
  CAN_SELL_BOXES: "Registrar la venta de una caja a un cliente.",
  CAN_LIST_BOX_SALES: "Ver el historial de ventas de cajas de su propia tienda.",
  CAN_LIST_ALL_BOX_SALES: "Ver el historial de ventas de cajas de todas las tiendas. Requiere listar ventas de cajas.",

  // Warehouse
  CAN_LIST_PACKAGES: "Ver la lista de paquetes en bodega.",
  CAN_VIEW_PACKAGES: "Abrir el detalle de un paquete.",
  CAN_VIEW_PACKAGE_RECEIPT: "Ver e imprimir el recibo de ingreso de un paquete.",
  CAN_CREATE_PACKAGES: "Registrar nuevos paquetes en bodega.",
  CAN_EDIT_PACKAGES: "Modificar los datos de un paquete existente.",
  CAN_DELETE_PACKAGES: "Eliminar permanentemente un paquete de bodega.",
  CAN_VIEW_OWN_PACKAGES: "Permite a un cliente ver solo sus propios paquetes en bodega.",

  // Shipping
  CAN_LIST_SHIPMENTS: "Ver la lista de envíos.",
  CAN_FULFILL_SHIPMENTS: "Marcar envíos como completados/despachados.",
  CAN_VIEW_SHIPMENT_RATES: "Consultar tarifas y cotizaciones de proveedores de envío.",
  CAN_SELECT_SHIPMENT_PROVIDER: "Elegir el proveedor de envío para una orden.",
  CAN_VIEW_SHIPMENT_LABEL: "Ver y descargar la etiqueta/guía de envío.",
  CAN_CANCEL_SHIPMENTS: "Cancelar un envío activo.",
  CAN_RECORD_SHIPMENT_EVENTS:
    "Registrar eventos de la línea de tiempo (recibido en bodega, cargado, en aduana, entregado...) y abrir o resolver incidencias. Queda asentado quién, cuándo y con qué evidencia.",

  // Routes
  CAN_LIST_ROUTES: "Ver el tablero de rutas y sus paradas.",
  CAN_VIEW_ROUTES: "Abrir el detalle de una ruta.",
  CAN_CREATE_ROUTES: "Crear nuevas rutas de entrega, recolección o caja vacía.",
  CAN_EDIT_ROUTES:
    "Modificar rutas: asignar conductor, optimizar, agregar/quitar/reordenar paradas y cambiar el origen.",
  CAN_CANCEL_ROUTES:
    "Cancelar una ruta planificada o activa; queda registrada como cancelada.",
  CAN_DELETE_ROUTES:
    "Eliminar permanentemente una ruta planificada o cancelada, sin dejar registro.",
  CAN_LIST_ALL_ROUTE_ORDERS:
    "Al crear una ruta, ofrecer órdenes de todas las tiendas. Sin este permiso solo se ofrecen las de la tienda propia.",

  // Drivers
  CAN_LIST_DRIVERS: "Ver la lista de conductores.",
  CAN_CREATE_DRIVERS: "Registrar nuevos conductores.",
  CAN_EDIT_DRIVERS: "Modificar los datos y la disponibilidad de un conductor.",

  // Tráilers
  CAN_LIST_TRAILERS: "Ver el catálogo de tráilers (unidades reales de flota).",
  CAN_CREATE_TRAILERS: "Dar de alta un tráiler nuevo en el catálogo.",
  CAN_EDIT_TRAILERS: "Modificar los datos de un tráiler o desactivarlo.",

  // Consolidados
  CAN_LIST_CONSOLIDATIONS: "Ver el menú Consolidados y el tablero de embarques.",
  CAN_VIEW_CONSOLIDATIONS:
    "Abrir un consolidado: sus órdenes, clientes, historial, conductor y tráiler. Abrir el detalle de una orden desde ahí requiere además poder ver órdenes.",
  CAN_CREATE_CONSOLIDATIONS:
    "Crear un consolidado nuevo: elegir tráiler y conductor, y cargarle órdenes. Incluye agregar o quitar órdenes.",
  CAN_EDIT_CONSOLIDATIONS:
    "Editar los datos de un consolidado en preparación, adjuntar evidencia y comentar la revisión de sus órdenes. No permite cambiar la verificación.",
  CAN_DELETE_CONSOLIDATIONS: "Eliminar permanentemente un consolidado.",
  CAN_MANAGE_CONSOLIDATION_PACKAGES:
    "Agregar órdenes completadas a un consolidado y quitarlas del embarque.",
  CAN_ADVANCE_CONSOLIDATION_STAGE:
    "Avanzar un consolidado a su siguiente etapa (preparación → ... → conciliado).",
  CAN_VERIFY_CONSOLIDATION_ORDERS:
    "Revisar las órdenes del embarque: marcar Revisado / Pendiente / Alerta, elegir el usuario verificador, comentar y guardar la revisión.",

  // Tariffs
  CAN_LIST_TARIFFS: "Ver la lista de tarifas configuradas.",
  CAN_VIEW_TARIFFS: "Abrir el detalle de una tarifa.",
  CAN_CREATE_TARIFFS: "Crear nuevas tarifas de envío.",
  CAN_EDIT_TARIFFS: "Modificar tarifas existentes.",
  CAN_DELETE_TARIFFS: "Eliminar permanentemente una tarifa.",

  // Zones
  CAN_LIST_ZONES: "Ver la lista de zonas geográficas.",
  CAN_VIEW_ZONES: "Abrir el detalle de una zona.",
  CAN_CREATE_ZONES: "Crear nuevas zonas geográficas.",
  CAN_EDIT_ZONES: "Modificar zonas existentes.",
  CAN_DELETE_ZONES: "Eliminar permanentemente una zona.",

  // Settings
  CAN_VIEW_SETTINGS: "Ver la configuración general del sistema.",
  CAN_EDIT_SETTINGS: "Modificar la configuración general del sistema.",

  // Notifications
  CAN_LIST_NOTIFICATIONS:
    "Ver la campana de notificaciones de su propia tienda y marcarlas como leídas.",
  CAN_LIST_ALL_NOTIFICATIONS:
    "Ver las notificaciones de todas las tiendas. Requiere ver notificaciones.",

  // Reports (per resource)
  CAN_VIEW_ORDER_REPORTS: "Acceder al reporte de órdenes y exportarlo.",
  CAN_VIEW_CUSTOMER_REPORTS: "Exportar el reporte de clientes.",
  CAN_VIEW_BOX_REPORTS: "Exportar el reporte de cajas.",
  CAN_VIEW_BOX_SALE_REPORTS: "Exportar el reporte de ventas de cajas.",
  CAN_VIEW_PACKAGE_REPORTS: "Exportar el reporte de paquetes en bodega.",
  CAN_VIEW_USER_REPORTS: "Exportar el reporte de usuarios.",
  CAN_VIEW_STORE_REPORTS: "Exportar el reporte de tiendas.",
  CAN_VIEW_TARIFF_REPORTS: "Exportar el reporte de tarifas.",
  CAN_VIEW_ZONE_REPORTS: "Exportar el reporte de zonas.",
};

export const PERMISSION_GROUPS: {
  label: string;
  icon: LucideIcon;
  permissions: Permission[];
}[] = [
    {
      label: "Órdenes",
      icon: ShoppingCart,
      permissions: [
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
        "CAN_CHANGE_ORDER_ZONE",
        "CAN_CHANGE_ORDER_STORE",
      ],
    },
    {
      label: "Detalles de orden",
      icon: DollarSign,
      permissions: [
        "CAN_VIEW_ORDER_FINANCIALS",
        "CAN_VIEW_ORDER_CUSTOMER_DATA",
        "CAN_VIEW_ORDER_SHIPPING_DATA",
        "CAN_VIEW_ORDER_CREATOR",
        "CAN_VIEW_ORDER_REFERENCES",
      ],
    },
    {
      label: "Clientes",
      icon: Users,
      permissions: [
        "CAN_LIST_CUSTOMERS",
        "CAN_LIST_ALL_CUSTOMERS",
        "CAN_VIEW_CUSTOMERS",
        "CAN_CREATE_CUSTOMERS",
        "CAN_EDIT_CUSTOMERS",
        "CAN_DELETE_CUSTOMERS",
        "CAN_PROVISION_CUSTOMER_ACCESS",
      ],
    },
    {
      label: "Cajas",
      icon: Package,
      permissions: [
        "CAN_LIST_BOXES",
        "CAN_LIST_ALL_BOXES",
        "CAN_VIEW_BOXES",
        "CAN_CREATE_BOXES",
        "CAN_EDIT_BOXES",
        "CAN_DELETE_BOXES",
        "CAN_SELL_BOXES",
        "CAN_LIST_BOX_SALES",
        "CAN_LIST_ALL_BOX_SALES",
      ],
    },
    {
      label: "Bodega",
      icon: Warehouse,
      permissions: [
        "CAN_LIST_PACKAGES",
        "CAN_VIEW_PACKAGES",
        "CAN_VIEW_PACKAGE_RECEIPT",
        "CAN_CREATE_PACKAGES",
        "CAN_EDIT_PACKAGES",
        "CAN_DELETE_PACKAGES",
        "CAN_VIEW_OWN_PACKAGES",
      ],
    },
    {
      label: "Envíos",
      icon: Truck,
      permissions: [
        "CAN_LIST_SHIPMENTS",
        "CAN_FULFILL_SHIPMENTS",
        "CAN_VIEW_SHIPMENT_RATES",
        "CAN_SELECT_SHIPMENT_PROVIDER",
        "CAN_VIEW_SHIPMENT_LABEL",
        "CAN_CANCEL_SHIPMENTS",
        "CAN_RECORD_SHIPMENT_EVENTS",
      ],
    },
    {
      label: "Rutas",
      icon: Route,
      permissions: [
        "CAN_LIST_ROUTES",
        "CAN_VIEW_ROUTES",
        "CAN_CREATE_ROUTES",
        "CAN_EDIT_ROUTES",
        "CAN_CANCEL_ROUTES",
        "CAN_DELETE_ROUTES",
        "CAN_LIST_ALL_ROUTE_ORDERS",
      ],
    },
    {
      label: "Conductores",
      icon: IdCard,
      permissions: [
        "CAN_LIST_DRIVERS",
        "CAN_CREATE_DRIVERS",
        "CAN_EDIT_DRIVERS",
      ],
    },
    {
      label: "Tráilers",
      icon: Truck,
      permissions: ["CAN_LIST_TRAILERS", "CAN_CREATE_TRAILERS", "CAN_EDIT_TRAILERS"],
    },
    {
      label: "Consolidados",
      icon: Container,
      permissions: [
        "CAN_LIST_CONSOLIDATIONS",
        "CAN_VIEW_CONSOLIDATIONS",
        "CAN_CREATE_CONSOLIDATIONS",
        "CAN_EDIT_CONSOLIDATIONS",
        "CAN_DELETE_CONSOLIDATIONS",
        "CAN_MANAGE_CONSOLIDATION_PACKAGES",
        "CAN_ADVANCE_CONSOLIDATION_STAGE",
        "CAN_VERIFY_CONSOLIDATION_ORDERS",
      ],
    },
    {
      label: "Tarifas",
      icon: DollarSign,
      permissions: [
        "CAN_LIST_TARIFFS",
        "CAN_VIEW_TARIFFS",
        "CAN_CREATE_TARIFFS",
        "CAN_EDIT_TARIFFS",
        "CAN_DELETE_TARIFFS",
      ],
    },
    {
      label: "Zonas",
      icon: MapPin,
      permissions: [
        "CAN_LIST_ZONES",
        "CAN_VIEW_ZONES",
        "CAN_CREATE_ZONES",
        "CAN_EDIT_ZONES",
        "CAN_DELETE_ZONES",
      ],
    },
    {
      label: "Tiendas",
      icon: Store,
      permissions: [
        "CAN_LIST_STORES",
        "CAN_VIEW_STORES",
        "CAN_CREATE_STORES",
        "CAN_EDIT_STORES",
        "CAN_DELETE_STORES",
      ],
    },
    {
      label: "Usuarios",
      icon: UserCog,
      permissions: [
        "CAN_LIST_USERS",
        "CAN_VIEW_USERS",
        "CAN_CREATE_USERS",
        "CAN_EDIT_USERS",
        "CAN_DELETE_USERS",
      ],
    },
    {
      label: "Configuración",
      icon: Settings,
      permissions: [
        "CAN_VIEW_SETTINGS",
        "CAN_EDIT_SETTINGS",
      ],
    },
    {
      label: "Notificaciones",
      icon: Bell,
      permissions: [
        "CAN_LIST_NOTIFICATIONS",
        "CAN_LIST_ALL_NOTIFICATIONS",
      ],
    },
    {
      label: "Reportes",
      icon: BarChart3,
      permissions: [
        "CAN_VIEW_ORDER_REPORTS",
        "CAN_VIEW_CUSTOMER_REPORTS",
        "CAN_VIEW_BOX_REPORTS",
        "CAN_VIEW_BOX_SALE_REPORTS",
        "CAN_VIEW_PACKAGE_REPORTS",
        "CAN_VIEW_USER_REPORTS",
        "CAN_VIEW_STORE_REPORTS",
        "CAN_VIEW_TARIFF_REPORTS",
        "CAN_VIEW_ZONE_REPORTS",
      ],
    },
  ];
