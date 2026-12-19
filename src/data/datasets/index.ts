import type { DatasetSpec } from "@/lib/python";
import { branchSalesDataset } from "./branch-sales";
import { gudangStokDataset } from "./gudang-stok";
import { hrPayrollDataset } from "./hr-payroll";
import { jsonEventsDataset } from "./json-events";
import { kafePosDataset } from "./kafe-pos";
import { kprFinanceDataset } from "./kpr-finance";
import { marketplaceBankDataset } from "./marketplace-bank";
import { orgHierarchyDataset } from "./org-hierarchy";
import { tokoRetailDataset } from "./toko-retail";
import { warungKasDataset } from "./warung-kas";

export {
  branchSalesDataset,
  gudangStokDataset,
  hrPayrollDataset,
  jsonEventsDataset,
  kafePosDataset,
  kprFinanceDataset,
  marketplaceBankDataset,
  orgHierarchyDataset,
  tokoRetailDataset,
  warungKasDataset,
};

export const DATASETS: DatasetSpec[] = [
  warungKasDataset,
  kafePosDataset,
  tokoRetailDataset,
  marketplaceBankDataset,
  hrPayrollDataset,
  gudangStokDataset,
  kprFinanceDataset,
  orgHierarchyDataset,
  jsonEventsDataset,
  branchSalesDataset,
];
