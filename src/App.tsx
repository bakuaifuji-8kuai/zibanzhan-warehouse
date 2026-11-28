import { HashRouter as Router, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import WarehousePage from "@/pages/Basic/Warehouse";
import CategoryPage from "@/pages/Basic/Category";
import ProductPage from "@/pages/Basic/Product";
import InboundPage from "@/pages/Inbound/InboundPage";
import OutboundPage from "@/pages/Outbound/OutboundPage";
import StockQueryPage from "@/pages/Stock/StockQuery";
import StockCheckPage from "@/pages/Stock/StockCheck";
import StockTransactionPage from "@/pages/Stock/StockTransaction";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<StockQueryPage />} />

          {/* 基础资料 */}
          <Route path="basic/warehouse" element={<WarehousePage />} />
          <Route path="basic/category" element={<CategoryPage />} />
          <Route path="basic/product" element={<ProductPage />} />

          {/* 入库管理 */}
          <Route path="inbound/production" element={<InboundPage type="production" />} />

          {/* 出库管理 */}
          <Route path="inbound/return-stock" element={<OutboundPage type="lowvalue" />} />

          {/* 库存管理 */}
          <Route path="stock/query" element={<StockQueryPage />} />
          <Route path="stock/check" element={<StockCheckPage />} />
          <Route path="stock/transaction" element={<StockTransactionPage />} />
        </Route>
      </Routes>
    </Router>
  );
}
