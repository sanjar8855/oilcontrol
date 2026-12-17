import type { ComponentType } from 'react';
import { ClientForm, ClientShow, Clients } from './more/clients';
import { BranchForm, Branches, CarMakeModels, CarMakes, CarModelShow, ExpenseForm, Expenses, More, Profile, Salaries, SalaryCreate, SalaryShow, UserForm, UserShow, UsersList, WorkshopSettings } from './more/more';
import { GlobalCatalog, GlobalProducts, GlobalTaxa, GlobalTaxon } from './more/globalCatalog';
import { PaymentShow, Payments } from './more/payments';
import { VehicleForm, VehicleShow, Vehicles } from './more/vehicles';
import { Catalog, CatalogBrand, CatalogCopy, CatalogPick } from './products/catalog';
import { AdjustStock, ProductForm, ProductShow, Products } from './products/products';
import { BulkCreate, Categories, CategoryForm, Inventories, InventoryCreate, InventoryShow } from './products/stock';
import { ReportBranches, ReportReminders, Reports } from './reports';
import NewService from './service/NewService';
import PaymentCreate from './service/PaymentCreate';
import QuickClient from './service/QuickClient';
import ServiceEdit from './service/ServiceEdit';
import ServiceHome from './service/ServiceHome';
import ServiceShow from './service/ServiceShow';
import { SupplierForm, SupplierPayment, SupplierShow, Suppliers } from './suppliers';

/** Ekran nomi → komponent (nav.push('name', params) shu yerdan topadi). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SCREENS: Record<string, ComponentType<any>> = {
    // Xizmat
    serviceHome: ServiceHome,
    newService: NewService,
    serviceShow: ServiceShow,
    serviceEdit: ServiceEdit,
    paymentCreate: PaymentCreate,
    quickClient: QuickClient,
    vehicleShow: VehicleShow,
    // Mahsulotlar
    products: Products,
    productShow: ProductShow,
    productForm: ProductForm,
    adjustStock: AdjustStock,
    catalog: Catalog,
    catalogBrand: CatalogBrand,
    catalogPick: CatalogPick,
    catalogCopy: CatalogCopy,
    bulkCreate: BulkCreate,
    inventories: Inventories,
    inventoryCreate: InventoryCreate,
    inventoryShow: InventoryShow,
    categories: Categories,
    categoryForm: CategoryForm,
    // Ta'minotchilar
    suppliers: Suppliers,
    supplierShow: SupplierShow,
    supplierForm: SupplierForm,
    supplierPayment: SupplierPayment,
    // Hisobot
    reports: Reports,
    reportReminders: ReportReminders,
    reportBranches: ReportBranches,
    // Ko'proq
    more: More,
    profile: Profile,
    clients: Clients,
    clientShow: ClientShow,
    clientForm: ClientForm,
    vehicles: Vehicles,
    vehicleForm: VehicleForm,
    payments: Payments,
    paymentShow: PaymentShow,
    expenses: Expenses,
    expenseForm: ExpenseForm,
    salaries: Salaries,
    salaryCreate: SalaryCreate,
    salaryShow: SalaryShow,
    users: UsersList,
    userShow: UserShow,
    userForm: UserForm,
    branches: Branches,
    workshopSettings: WorkshopSettings,
    branchForm: BranchForm,
    carMakes: CarMakes,
    carMakeModels: CarMakeModels,
    carModelShow: CarModelShow,
    globalCatalog: GlobalCatalog,
    globalProducts: GlobalProducts,
    globalTaxa: GlobalTaxa,
    globalTaxon: GlobalTaxon,
};
