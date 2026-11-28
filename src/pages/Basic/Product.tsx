import { useState, useRef, useMemo } from 'react';
import { Upload, Download, FileSpreadsheet, Eye, X } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { PrimaryButton, DefaultButton, TextButton } from '@/components/common/Button';
import Button from '@/components/common/Button';
import { SearchBar, SearchField } from '@/components/common/SearchField';
import DataTable from '@/components/common/DataTable';
import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import Modal from '@/components/common/Modal';
import Badge from '@/components/common/Badge';
import FeatureHelpButton from '@/components/common/FeatureHelpButton';
import { useStore } from '@/store/useStore';
import { cn, generateId } from '@/utils';
import type { Product } from '@/types';
import * as XLSX from 'xlsx';

const helpContent = {
  title: '物资档案管理 - 功能操作说明',
  description: '物资档案是仓库管理系统的基础数据模块，用于管理所有物资的基本信息。物资可手工新增，也可通过 Excel 批量导入。本页面支持新增、编辑、删除、导入、导出等操作。',
  sections: [
    {
      heading: '一、物资档案概述',
      items: [
        '数据性质：物资档案是仓库管理系统的基础数据，是所有入库、出库等业务的数据基础',
        '记录内容：包含物资编码、名称、规格型号、单位、产地、材质、重量、尺寸等基本信息',
        '编码规则：物资编码由前缀（可自定义）+ 5位数字后缀组成，如 QD00001、P00002',
        '类别管理：每个物资必须归属一个类别，类别决定物资编码的前缀（如 QD 开头）',
        '状态控制：物资有启用/禁用两种状态，禁用的物资理论上不可在业务中使用',
        '新增方式：点击「新增物资档案」按钮手工新增，也可通过 Excel 批量导入'
      ]
    },
    {
      heading: '二、状态说明',
      items: [
        '启用（绿色标签）：表示该物资可用，可正常进行出入库等业务操作',
        '禁用（灰色标签）：表示该物资暂时不可用，建议禁用而非删除以保留历史数据'
      ]
    },
    {
      heading: '三、数据筛选功能',
      items: [
        '关键词搜索：支持模糊匹配物资编码和物资名称，不区分大小写',
        '状态筛选：下拉选择「启用」或「禁用」进行精确筛选',
        '组合筛选：多个筛选条件同时生效，取交集',
        '点击搜索：搜索区域的条件需要点击「搜索」按钮才应用到列表',
        '重置功能：点击「重置」按钮清空所有筛选条件'
      ]
    },
    {
      heading: '四、新增物资功能',
      items: [
        '操作入口：点击页面右上角「新增物资档案」按钮',
        '必填项：类别、物资名称、单位',
        '编码生成：选择类别后，系统按类别编码前缀自动生成物资编码',
        '快速建类：新增时可点击「+ 新增」按钮快速创建新类别',
        '保存逻辑：点击「保存」后立即加入列表数据'
      ]
    },
    {
      heading: '五、编辑物资功能',
      items: [
        '操作入口：点击列表操作列的「编辑」按钮',
        '不可编辑字段：类别、物资编码 不可修改（以灰色只读方式显示）',
        '可编辑字段：物资名称、规格型号、单位、产地、材质、重量、尺寸、状态等均可编辑',
        '编码说明：编辑时物资编码只读显示，不可修改，这是为了保证编码的稳定性和可追溯性',
        '保存逻辑：点击「保存」后立即更新列表数据'
      ]
    },
    {
      heading: '六、导入导出功能',
      items: [
        '导入操作：点击「导入」按钮，选择 Excel 文件（.xlsx 或 .xls）',
        '模板下载：点击「下载模板」获取标准导入模板，包含所有字段说明和示例行',
        '导入预览：选择文件后显示预览列表，包含数据校验结果',
        '校验规则：物资名称为必填项，状态字段支持「启用」/「禁用」两种值',
        '编码生成：导入时自动生成唯一编码，默认前缀为 P，后缀为5位数字',
        '错误处理：导入失败的数据行会显示错误原因，可修正后重新导入',
        '导出操作：点击「导出」按钮，将当前筛选后的数据导出为 Excel 文件',
        '导出内容：包含物资完整基本信息'
      ]
    },
    {
      heading: '七、注意事项与边界',
      items: [
        '编码稳定性：物资编码生成后不可修改，请确保编码规则合理规划',
        '类别不可改：编辑物资时类别不可修改，如需修改只能删除后重新新增',
        '禁用而非删除：不再使用的物资建议禁用而非删除，以保留历史数据关联',
        '导入建议：批量导入前请先下载模板，按照模板格式准备数据',
        '数据备份：重要数据操作前建议导出备份，防止误操作导致数据丢失'
      ]
    }
  ]
};

export default function ProductPage() {
  const { products, addProduct, updateProduct, deleteProduct, categories, addCategory } = useStore();
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [appliedFilter, setAppliedFilter] = useState({
    searchText: '',
    statusFilter: '',
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Product | null>(null);
  const [viewingItem, setViewingItem] = useState<Product | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<{
    code: string;
    codePrefix: string;
    codeSuffix: string;
    name: string;
    unit: string;
    specification: string;
    origin: string;
    material: string;
    weight: string;
    dimensions: string;
    categoryId: string;
    categoryName: string;
    isContractItem: boolean;
    status: 'enabled' | 'disabled';
  }>({
    code: '',
    codePrefix: 'P',
    codeSuffix: '',
    name: '',
    unit: '',
    specification: '',
    origin: '',
    material: '',
    weight: '',
    dimensions: '',
    categoryId: '',
    categoryName: '',
    isContractItem: false,
    status: 'enabled',
  });

  const filteredData = useMemo(() => {
    return products
      .filter((item) => {
        const matchSearch = !appliedFilter.searchText ||
          item.code.toLowerCase().includes(appliedFilter.searchText.toLowerCase()) ||
          item.name.toLowerCase().includes(appliedFilter.searchText.toLowerCase());
        const matchStatus = !appliedFilter.statusFilter || item.status === appliedFilter.statusFilter;
        return matchSearch && matchStatus;
      });
  }, [products, appliedFilter]);

  const columns: ColumnDef<Product, unknown>[] = [
    { accessorKey: 'code', header: '物资编码' },
    { accessorKey: 'name', header: '物资名称' },
    {
      id: 'categoryName',
      header: '类别',
      cell: ({ row }) => row.original.categoryName || '-',
    },
    { accessorKey: 'specification', header: '规格型号' },
    { accessorKey: 'unit', header: '单位' },
    {
      accessorKey: 'status',
      header: '状态',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'enabled' ? 'success' : 'default'}>
          {row.original.status === 'enabled' ? '启用' : '禁用'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: '操作',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 flex-wrap">
          <TextButton onClick={() => { setViewingItem(row.original); setViewModalOpen(true); }}>
            <Eye size={14} />
          </TextButton>
          <TextButton onClick={() => handleEdit(row.original)}>
            编辑
          </TextButton>
          <TextButton type="danger" onClick={() => handleDelete(row.original.id)}>
            删除
          </TextButton>
        </div>
      ),
    },
  ];

  const statusOptions = [
    { value: 'enabled', label: '启用' },
    { value: 'disabled', label: '禁用' },
  ];

  const handleSearch = () => {
    setAppliedFilter({
      searchText,
      statusFilter,
    });
  };

  const handleReset = () => {
    setSearchText('');
    setStatusFilter('');
    setAppliedFilter({
      searchText: '',
      statusFilter: '',
    });
  };

  // 生成唯一编码：前缀（用户定义）+ 后缀（系统自动生成，全局唯一）
  const generateProductCode = (prefix: string, existingProducts: Product[]) => {
    // 提取所有数字后缀，找出全局最大值
    const allNumericSuffixes = existingProducts
      .map(p => {
        // 提取编码中的数字部分（最后连续的数字）
        const match = p.code.match(/(\d+)$/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter(n => n > 0);

    const maxNum = allNumericSuffixes.length > 0 ? Math.max(...allNumericSuffixes) : 0;
    const nextNum = maxNum + 1;

    // 使用用户定义的前缀 + 5位数字后缀
    const suffix = nextNum.toString().padStart(5, '0');
    return {
      prefix,
      suffix,
      code: prefix + suffix
    };
  };

  const handlePrefixChange = (newPrefix: string) => {
    if (!editingItem) {
      const { prefix, suffix, code } = generateProductCode(newPrefix, products);
      setFormData({ ...formData, codePrefix: prefix, codeSuffix: suffix, code });
    } else {
      setFormData({ ...formData, codePrefix: newPrefix });
    }
  };

  const handleEdit = (item: Product) => {
    setEditingItem(item);
    const match = item.code.match(/^([A-Za-z]+)(\d+)$/);
    const codePrefix = match ? match[1] : '';
    const codeSuffix = match ? match[2] : '';
    setFormData({
      code: item.code,
      codePrefix: item.codePrefix || codePrefix,
      codeSuffix: codeSuffix,
      name: item.name,
      unit: item.unit,
      specification: item.specification || '',
      origin: item.origin || '',
      material: item.material || '',
      weight: item.weight || '',
      dimensions: item.dimensions || '',
      categoryId: item.categoryId || '',
      categoryName: item.categoryName || '',
      isContractItem: item.isContractItem || false,
      status: item.status,
    });
    setModalOpen(true);
  };

  const [quickCategoryModalOpen, setQuickCategoryModalOpen] = useState(false);
  const [quickCategoryForm, setQuickCategoryForm] = useState({ name: '', codePrefix: '' });

  // 新增物资档案：重置表单并打开弹窗
  const openAddProduct = () => {
    setEditingItem(null);
    const { prefix, suffix, code } = generateProductCode('P', products);
    setFormData({
      code,
      codePrefix: prefix,
      codeSuffix: suffix,
      name: '',
      unit: '',
      specification: '',
      origin: '',
      material: '',
      weight: '',
      dimensions: '',
      categoryId: '',
      categoryName: '',
      isContractItem: false,
      status: 'enabled',
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (categoryId: string) => {
    const category = categories.find((c: any) => c?.id === categoryId);
    const prefix = category?.codePrefix || 'P';
    if (!editingItem) {
      const { prefix: newPrefix, suffix, code } = generateProductCode(prefix, products);
      setFormData({
        ...formData,
        categoryId: categoryId,
        categoryName: category?.name || '',
        codePrefix: newPrefix,
        codeSuffix: suffix,
        code,
      });
    } else {
      setFormData({
        ...formData,
        categoryId: categoryId,
        categoryName: category?.name || '',
      });
    }
  };

  const handleQuickCategoryAdd = () => {
    if (!quickCategoryForm.name) {
      alert('请填写分类名称');
      return;
    }
    const newCategory = {
      id: 'CAT' + Date.now(),
      code: quickCategoryForm.codePrefix || ('CAT' + Date.now().toString().slice(-4)),
      name: quickCategoryForm.name,
      codePrefix: quickCategoryForm.codePrefix.toUpperCase(),
      sort: categories.length + 1,
    };
    addCategory(newCategory);
    setQuickCategoryModalOpen(false);
    setQuickCategoryForm({ name: '', codePrefix: '' });
    handleCategoryChange(newCategory.id);
  };

  const handleDelete = (id: string) => {
    if (confirm('确定要删除吗？')) {
      deleteProduct(id);
    }
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.unit) {
      alert('请填写必填项：物资名称、单位');
      return;
    }
    if (!formData.categoryId) {
      alert('请选择类别');
      return;
    }

    if (editingItem) {
      updateProduct(editingItem.id, formData);
    } else {
      addProduct({
        id: generateId(),
        ...formData,
      });
    }
    setModalOpen(false);
  };

  const handleDownloadTemplate = () => {
    const availableCategories = categories
      .filter((c: any) => c?.name)
      .map((c: any) => c.name);
    const categoryHint = availableCategories.length > 0
      ? `可选值：${availableCategories.join('、')}`
      : '请先在基础资料中创建物资类别';

    const templateData = [
      {
        '类别(必填)': '',
        '物资名称(必填)': '',
        '规格型号': '',
        '单位(必填)': '',
        '产地': '',
        '材质': '',
        '重量': '',
        '尺寸': '',
        '状态': '启用/禁用',
      },
      {
        '类别(必填)': availableCategories[0] || '(请填真实类别名称)',
        '物资名称(必填)': '示例物资1',
        '规格型号': '1m*2m',
        '单位(必填)': '块',
        '产地': '浙江',
        '材质': '铝合金+PVC',
        '重量': '',
        '尺寸': '',
        '状态': '启用',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '物资导入模板');
    ws['!cols'] = [
      { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 15 },
      { wch: 10 }, { wch: 15 }, { wch: 15 }, { wch: 10 },
      { wch: 15 }, { wch: 10 },
    ];
    // 在 A1 插入一行说明
    XLSX.utils.sheet_add_aoa(ws, [[`说明：类别列填写类别名称（${categoryHint}），系统会自动匹配对应编码前缀生成物资编码。`]], { origin: 'A1' });
    XLSX.writeFile(wb, '物资导入模板.xlsx');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        let jsonData = XLSX.utils.sheet_to_json(firstSheet) as any[];

        // 跳过模板说明行（A1的说明文字可能被解析成行数据）
        jsonData = jsonData.filter(row => {
          const firstVal = Object.values(row)[0];
          if (!firstVal) return true;
          // 说明行特征：第一列包含"说明"或"可选值"
          const str = String(firstVal);
          return !str.includes('说明') && !str.includes('可选值') && !str.includes('类别列填写');
        });

        const errors: string[] = [];
        const previewData: any[] = [];
        let lastGeneratedSuffix = 0;

        // 表头兼容函数：支持新旧表头
        const getVal = (row: any, keys: string[]) => {
          for (const k of keys) {
            if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
              return String(row[k]).trim();
            }
          }
          return '';
        };

        jsonData.forEach((row, index) => {
          const rowNum = index + 2;
          // 兼容新旧表头
          const categoryName = getVal(row, ['类别(必填)', '类别']);
          const name = getVal(row, ['物资名称(必填)', '物资名称']);
          const specification = getVal(row, ['规格型号']);
          const unit = getVal(row, ['单位(必填)', '单位']);
          const origin = getVal(row, ['产地']);
          const material = getVal(row, ['材质']);
          const weight = getVal(row, ['重量']);
          const dimensions = getVal(row, ['尺寸']);
          const status = getVal(row, ['状态']);

          // 校验
          if (!categoryName) {
            errors.push(`第${rowNum}行：类别不能为空`);
            return;
          }
          if (!name) {
            errors.push(`第${rowNum}行：物资名称不能为空`);
            return;
          }
          if (!unit) {
            errors.push(`第${rowNum}行：单位不能为空`);
            return;
          }

          // 用类别名匹配类别 → 拿 categoryId 和 codePrefix
          const matchedCategory = categories.find(
            (c: any) => c?.name?.trim() === categoryName
          );
          if (!matchedCategory) {
            errors.push(`第${rowNum}行：类别"${categoryName}"不存在，请先在基础资料中创建该类别`);
            return;
          }

          const productStatus = status.includes('禁用') ? 'disabled' : 'enabled';
          // 使用类别对应的编码前缀
          const prefix = (matchedCategory.codePrefix || 'P').toUpperCase();

          // 全局 suffix 递增，确保唯一
          const allCodes = [...products.map(p => p.code), ...previewData.map(p => p.code)];
          const allNumericSuffixes = allCodes
            .map((c: string) => {
              const match = c.match(/(\d+)$/);
              return match ? parseInt(match[1], 10) : 0;
            })
            .filter((n: number) => n > 0);
          const maxNum = allNumericSuffixes.length > 0 ? Math.max(...allNumericSuffixes) : 0;
          const nextNum = Math.max(maxNum, lastGeneratedSuffix) + 1;
          lastGeneratedSuffix = nextNum;
          const suffix = nextNum.toString().padStart(5, '0');
          const code = prefix + suffix;

          previewData.push({
            code,
            codePrefix: prefix,
            codeSuffix: suffix,
            name,
            specification,
            unit,
            origin,
            material,
            weight,
            dimensions,
            categoryId: matchedCategory.id,
            categoryName: matchedCategory.name,
            isContractItem: false,
            status: productStatus,
          });
        });

        setImportPreview(previewData);
        setImportErrors(errors);
        setImportModalOpen(true);
      } catch (error) {
        alert('文件解析失败，请检查文件格式是否正确');
        console.error(error);
      }
    };
    reader.readAsArrayBuffer(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleConfirmImport = () => {
    let successCount = 0;
    importPreview.forEach(item => {
      addProduct({
        id: generateId(),
        ...item,
      });
      successCount++;
    });

    alert(`成功导入 ${successCount} 条物资数据`);
    setImportModalOpen(false);
    setImportPreview([]);
    setImportErrors([]);
  };

  const handleExport = () => {
    if (filteredData.length === 0) {
      alert('没有可导出的数据');
      return;
    }

    const exportData = filteredData.map(item => ({
      '物资编码': item.code,
      '类别': item.categoryName || '-',
      '物资名称': item.name,
      '规格型号': item.specification || '-',
      '单位': item.unit,
      '产地': item.origin || '-',
      '材质': item.material || '-',
      '重量': item.weight || '-',
      '尺寸': item.dimensions || '-',
      '状态': item.status === 'enabled' ? '启用' : '禁用',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '物资档案');
    XLSX.writeFile(wb, `物资档案导出_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#303133]">物资档案</h2>
          <FeatureHelpButton content={helpContent} />
        </div>
        <div className="flex items-center gap-2">
          <PrimaryButton onClick={openAddProduct} icon={<Upload size={16} />}>
            新增物资档案
          </PrimaryButton>
          <DefaultButton onClick={() => fileInputRef.current?.click()} icon={<Upload size={16} />}>
            导入
          </DefaultButton>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileUpload}
            className="hidden"
          />
          <DefaultButton onClick={handleDownloadTemplate} icon={<Download size={16} />}>
            下载模板
          </DefaultButton>
          <DefaultButton onClick={handleExport} icon={<Download size={16} />}>
            导出
          </DefaultButton>
        </div>
      </div>

      <SearchBar onSearch={handleSearch} onReset={handleReset}>
        <SearchField
          label="关键词"
          placeholder="搜索物资编码/名称"
          value={searchText}
          onChange={setSearchText}
          type="input"
          width="w-[260px]"
        />
        <SearchField
          label="状态"
          value={statusFilter}
          onChange={setStatusFilter}
          options={statusOptions}
          type="select"
        />
      </SearchBar>

      <DataTable data={filteredData} columns={columns} pageSize={15} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? '编辑物资' : '新增物资'}
        size="max-w-3xl"
      >
        <div className="space-y-4 min-w-[700px]">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#303133] mb-1">
                类别 <span className="text-[#f56c6c]">*</span>
              </label>
              <div className="flex items-center gap-2">
                <select
                  className={`flex-1 h-8 px-2 border border-[#dcdfe6] rounded bg-white text-[#303133] focus:outline-none focus:border-[#2f54eb] text-sm ${editingItem ? 'bg-[#f5f7fa] text-[#909399] cursor-not-allowed' : ''}`}
                  value={formData.categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  disabled={!!editingItem}
                >
                  <option value="">请选择</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}{c.codePrefix ? ` (${c.codePrefix})` : ''}</option>
                  ))}
                </select>
                {!editingItem && (
                  <button
                    type="button"
                    className="h-8 px-2 border border-[#dcdfe6] rounded bg-white text-[#303133] hover:border-[#2f54eb] hover:text-[#2f54eb] text-sm whitespace-nowrap"
                    onClick={() => {
                      setQuickCategoryForm({ name: '', codePrefix: '' });
                      setQuickCategoryModalOpen(true);
                    }}
                  >
                    + 新增
                  </button>
                )}
              </div>
            </div>
            <Input
              label="物资名称 *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#303133] mb-1">
                物资编码
              </label>
              {editingItem ? (
                // 编辑模式：整体只读
                <input
                  type="text"
                  disabled
                  className="w-full h-8 px-2 border border-[#dcdfe6] rounded bg-[#f5f7fa] text-[#909399] cursor-not-allowed"
                  value={formData.code}
                />
              ) : (
                // 新增模式：前缀可编辑 + 后缀只读
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    className="w-20 h-8 px-2 border border-[#dcdfe6] rounded text-sm focus:outline-none focus:border-blue-500"
                    value={formData.codePrefix}
                    onChange={(e) => handlePrefixChange(e.target.value)}
                    placeholder="如P"
                    maxLength={5}
                  />
                  <span className="text-[#303133]">+</span>
                  <input
                    type="text"
                    disabled
                    className="w-24 h-8 px-2 border border-[#dcdfe6] rounded bg-[#f5f7fa] text-[#909399] cursor-not-allowed text-sm"
                    value={formData.codeSuffix}
                  />
                </div>
              )}
              <div className="text-xs text-[#909399] mt-1">
                {editingItem ? '' : '前缀可修改，后缀系统自动生成'}
              </div>
            </div>
            <Input
              label="单位 *"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="如: 吨、个、台"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input
              label="规格型号"
              value={formData.specification}
              onChange={(e) => setFormData({ ...formData, specification: e.target.value })}
              placeholder="如: 10mm*1000mm*2000mm"
            />
            <Input
              label="产地"
              value={formData.origin}
              onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
            />
            <Input
              label="材质"
              value={formData.material}
              onChange={(e) => setFormData({ ...formData, material: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input
              label="重量"
              value={formData.weight}
              onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
              placeholder="如: 50kg"
            />
            <Input
              label="尺寸"
              value={formData.dimensions}
              onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
              placeholder="如: 900*600*300mm"
            />
            <Select
              label="状态"
              options={statusOptions}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'enabled' | 'disabled' })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>
              保存
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={quickCategoryModalOpen}
        onClose={() => setQuickCategoryModalOpen(false)}
        title="新增类别"
        size="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#303133] mb-1">
              分类名称 <span className="text-[#f56c6c]">*</span>
            </label>
            <input
              type="text"
              className="w-full h-8 px-2 border border-[#dcdfe6] rounded text-sm focus:outline-none focus:border-blue-500"
              value={quickCategoryForm.name}
              onChange={(e) => setQuickCategoryForm({ ...quickCategoryForm, name: e.target.value })}
              placeholder="如：强电物资"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#303133] mb-1">
              编码前缀
            </label>
            <input
              type="text"
              className="w-full h-8 px-2 border border-[#dcdfe6] rounded text-sm focus:outline-none focus:border-blue-500"
              value={quickCategoryForm.codePrefix}
              onChange={(e) => setQuickCategoryForm({ ...quickCategoryForm, codePrefix: e.target.value.toUpperCase() })}
              placeholder="如：QD（2位英文字母）"
              maxLength={10}
            />
            <div className="text-xs text-[#909399] mt-1">选择该类别时，物资编码将此前缀开头</div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setQuickCategoryModalOpen(false)}>
              取消
            </Button>
            <Button onClick={handleQuickCategoryAdd}>
              保存
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        title="物资详情"
        size="max-w-3xl"
      >
        {viewingItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-slate-500">物资编码：</span>
                <span className="font-medium">{viewingItem.code}</span>
              </div>
              <div>
                <span className="text-slate-500">物资名称：</span>
                <span className="font-medium">{viewingItem.name}</span>
              </div>
              <div>
                <span className="text-slate-500">单位：</span>
                <span>{viewingItem.unit}</span>
              </div>
              <div>
                <span className="text-slate-500">规格型号：</span>
                <span>{viewingItem.specification || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">产地：</span>
                <span>{viewingItem.origin || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">材质：</span>
                <span>{viewingItem.material || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">重量：</span>
                <span>{viewingItem.weight || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">尺寸：</span>
                <span>{viewingItem.dimensions || '-'}</span>
              </div>
              <div>
                <span className="text-slate-500">状态：</span>
                <Badge variant={viewingItem.status === 'enabled' ? 'success' : 'default'}>
                  {viewingItem.status === 'enabled' ? '启用' : '禁用'}
                </Badge>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" onClick={() => setViewModalOpen(false)}>
                关闭
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setImportPreview([]);
          setImportErrors([]);
        }}
        title="导入预览"
        size="max-w-[1000px]"
      >
        <div className="space-y-4">
          {importErrors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="text-sm text-red-600 font-medium mb-2">以下数据存在问题：</div>
              <ul className="text-xs text-red-500 space-y-1">
                {importErrors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            </div>
          )}

          {importPreview.length > 0 ? (
            <>
              <div className="text-sm text-slate-600">
                共 <span className="font-semibold text-blue-600">{importPreview.length}</span> 条数据待导入
              </div>
              <div className="max-h-[400px] overflow-auto border border-slate-200 rounded">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">系统编码</th>
                      <th className="px-3 py-2 text-left font-medium">物资名称</th>
                      <th className="px-3 py-2 text-left font-medium">规格型号</th>
                      <th className="px-3 py-2 text-left font-medium">单位</th>
                      <th className="px-3 py-2 text-left font-medium">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.map((item, i) => (
                      <tr key={i} className="border-t border-slate-100">
                        <td className="px-3 py-2">{item.code}</td>
                        <td className="px-3 py-2">{item.name}</td>
                        <td className="px-3 py-2">{item.specification || '-'}</td>
                        <td className="px-3 py-2">{item.unit || '-'}</td>
                        <td className="px-3 py-2">
                          <span className={item.status === 'enabled' ? 'text-green-600' : 'text-slate-400'}>
                            {item.status === 'enabled' ? '启用' : '禁用'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-slate-400">
              <FileSpreadsheet size={48} className="mx-auto mb-3 opacity-50" />
              <p>没有可导入的数据</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="secondary" onClick={() => {
              setImportModalOpen(false);
              setImportPreview([]);
              setImportErrors([]);
            }}>
              取消
            </Button>
            <Button
              onClick={handleConfirmImport}
              disabled={importPreview.length === 0}
            >
              确认导入
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
