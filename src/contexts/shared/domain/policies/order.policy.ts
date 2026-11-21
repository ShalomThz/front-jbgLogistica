import { hasAll, hasAny } from "./Policy";

export const orderPolicies = {
  // List (unificado)
  list: hasAll("CAN_LIST_ORDERS"),
  // Buscar órdenes: también quien agrega órdenes a un consolidado, para el
  // selector de órdenes disponibles. Sólo protege `/order/find`.
  find: hasAny("CAN_LIST_ORDERS", "CAN_MANAGE_CONSOLIDATION_PACKAGES"),
  listAll: hasAll("CAN_LIST_ALL_ORDERS"),

  // Partner
  viewPartner: hasAll("CAN_VIEW_PARTNER_ORDERS"),
  createPartner: hasAll("CAN_CREATE_PARTNER_ORDERS"),
  editPartner: hasAll("CAN_EDIT_PARTNER_ORDERS"),
  deletePartner: hasAll("CAN_DELETE_PARTNER_ORDERS"),

  // HQ
  viewHQ: hasAll("CAN_VIEW_HQ_ORDERS"),
  createHQ: hasAll("CAN_CREATE_HQ_ORDERS"),
  editHQ: hasAll("CAN_EDIT_HQ_ORDERS"),
  deleteHQ: hasAll("CAN_DELETE_HQ_ORDERS"),

  // Combinados (acceso si tiene permiso en partner O hq)
  view: hasAny("CAN_VIEW_PARTNER_ORDERS", "CAN_VIEW_HQ_ORDERS"),
  edit: hasAny("CAN_EDIT_PARTNER_ORDERS", "CAN_EDIT_HQ_ORDERS"),
  delete: hasAny("CAN_DELETE_PARTNER_ORDERS", "CAN_DELETE_HQ_ORDERS"),

  // Cambiar la zona de tarifas al cotizar (por defecto es la de la tienda)
  changeZone: hasAll("CAN_CHANGE_ORDER_ZONE"),

  // Crear/editar órdenes a nombre de otra tienda distinta a la del usuario
  changeStore: hasAll("CAN_CHANGE_ORDER_STORE"),

  // Detalles de orden
  // Costos internos: total de guías, desglose y costo del carrier.
  viewFinancials: hasAll("CAN_VIEW_ORDER_FINANCIALS"),
  // Grupos de datos. Solo deciden qué muestra el front; la API manda todo.
  viewCustomerData: hasAll("CAN_VIEW_ORDER_CUSTOMER_DATA"),
  viewShippingData: hasAll("CAN_VIEW_ORDER_SHIPPING_DATA"),
  viewCreator: hasAll("CAN_VIEW_ORDER_CREATOR"),
  viewReferences: hasAll("CAN_VIEW_ORDER_REFERENCES"),

  // Reportes
  viewReports: hasAll("CAN_VIEW_ORDER_REPORTS"),
};
