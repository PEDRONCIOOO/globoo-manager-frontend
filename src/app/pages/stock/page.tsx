"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Settings,
  BarChart3,  
  AlertCircle,
  Tag,
  Boxes,
  ArrowUpDown,
  PackageX,
  PackageCheck
} from 'lucide-react';
import { toast } from 'sonner';

// Importações dos componentes UI
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';

// Importações dos types
import { 
  Category, 
  CategoryFilters,
  CreateCategoryRequest,  
} from '@/types/category.type';
import { 
  Product, 
  ProductFilters,
  CreateProductRequest,
  ProductStats
} from '@/types/product.type';
import { 
  StockMovement,
  StockMovementFilters
} from '@/types/StockMovement.type';
import { 
  MovementType, 
  ProductStatus,
  MovementTypeDescriptions,
  ProductStatusDescriptions
} from '@/types/enums.type';

// Importações dos services
import { 
  getCategories, 
  handleCreateCategory, 
  handleUpdateCategory, 
  handleDeleteCategory 
} from '@/servers/category/category.actions';
import { 
  getProducts, 
  getProductStats,
  getLowStockProducts,
  handleCreateProduct, 
  handleUpdateProduct, 
  handleDeleteProduct 
} from '@/servers/product/product.actions';
import { 
  getStockMovements,
  handleCreateStockEntry,
  handleCreateStockExit,
  handleCreateStockAdjustment
} from '@/servers/stockMovement/stockMovement.actions';

const StockPage: React.FC = () => {
  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        when: "beforeChildren" as const,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: "spring", stiffness: 260, damping: 20 }
    }
  };

  // Estados principais
  const [activeTab, setActiveTab] = useState<'dashboard' | 'categories' | 'products' | 'movements'>('dashboard');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Estados dos dados
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);

  // Estados de estatísticas
  const [productStats, setProductStats] = useState<ProductStats | null>(null);

  // Estados de modais e formulários
  const [isCreateCategoryModalOpen, setIsCreateCategoryModalOpen] = useState(false);
  const [isCreateProductModalOpen, setIsCreateProductModalOpen] = useState(false);
  const [isCreateMovementModalOpen, setIsCreateMovementModalOpen] = useState(false);
  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState(false);
  const [isEditProductModalOpen, setIsEditProductModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Estados de formulários
  const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ type: 'category' | 'product'; id: string; name: string } | null>(null);

  // Estados de filtros
  const [categoryFilters, setCategoryFilters] = useState<CategoryFilters>({ page: 1, limit: 10 });
  const [productFilters, setProductFilters] = useState<ProductFilters>({ page: 1, limit: 10 });
  const [movementFilters, setMovementFilters] = useState<StockMovementFilters>({ page: 1, limit: 10 });

  // Estados de paginação
  const [categoryPagination, setCategoryPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [productPagination, setProductPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [movementPagination, setMovementPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  // Estados dos formulários
  const [categoryForm, setCategoryForm] = useState<CreateCategoryRequest>({
    name: '',
    description: '',
    isActive: true
  });

  const [productForm, setProductForm] = useState<CreateProductRequest>({
    code: '',
    name: '',
    description: '',
    categoryId: '',
    unit: 'UN',
    minStock: 0,
    maxStock: null,
    currentStock: 0,
    unitPrice: 0,
    supplier: '',
    status: ProductStatus.ACTIVE
  });

  const [movementForm, setMovementForm] = useState<{
    productId: string;
    type: MovementType;
    quantity: number;
    newQuantity?: number;
    unitPrice?: number;
    reason: string;
    description: string;
  }>({
    productId: '',
    type: MovementType.ENTRY,
    quantity: 0,
    newQuantity: 0,
    unitPrice: 0,
    reason: '',
    description: ''
  });

  // Funções auxiliares com useCallback
  const handleError = useCallback((message: string, err: unknown) => {
    console.error(`${message}:`, err);
    setError(message);
    toast.error("Erro", { description: message });
  }, []);

  const clearError = useCallback(() => {
    setError('');
  }, []);

  // Efeito para verificar o tema
  useEffect(() => {
    // Verificar o tema inicial
    const savedTheme = localStorage.getItem('theme');
    const isDark = savedTheme === 'dark' ||
      (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Listener para mudanças de tema
    const handleThemeChange = (e: CustomEvent) => {
      const newTheme = e.detail?.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };

    window.addEventListener('themeToggled', handleThemeChange as EventListener);
    return () => window.removeEventListener('themeToggled', handleThemeChange as EventListener);
  }, []);

  // Verificar autenticação antes de fazer requisições
  const checkAuthentication = useCallback(() => {
    const hasAuthCookie = document.cookie.includes('session=');
    if (!hasAuthCookie) {
      window.location.href = '/auth/login';
      return false;
    }
    return true;
  }, []);

  // Funções de carregamento de dados
  const loadDashboardData = useCallback(async () => {
    if (!checkAuthentication()) return;
    
    try {
      const [statsResult, lowStockResult] = await Promise.all([
        getProductStats(),
        getLowStockProducts(1, 5)
      ]);

      if (statsResult) setProductStats(statsResult);
      if (lowStockResult) setLowStockProducts(lowStockResult.products);
      clearError();
    } catch (err) {
      handleError('Erro ao carregar dashboard', err);
    }
  }, [checkAuthentication, clearError, handleError]);

  const loadCategories = useCallback(async () => {
    if (!checkAuthentication()) return;
    
    try {
      const result = await getCategories(categoryFilters);
      if (result) {
        setCategories(result.categories);
        setCategoryPagination(result.pagination);
        clearError();
      }
    } catch (err) {
      handleError('Erro ao carregar categorias', err);
    }
  }, [categoryFilters, checkAuthentication, clearError, handleError]);

  const loadProducts = useCallback(async () => {
    if (!checkAuthentication()) return;
    
    try {
      const result = await getProducts(productFilters);
      if (result) {
        setProducts(result.products);
        setProductPagination(result.pagination);
        clearError();
      }
    } catch (err) {
      handleError('Erro ao carregar produtos', err);
    }
  }, [productFilters, checkAuthentication, clearError, handleError]);

  const loadMovements = useCallback(async () => {
    if (!checkAuthentication()) return;
    
    try {
      const result = await getStockMovements(movementFilters);
      if (result) {
        setMovements(result.movements);
        setMovementPagination(result.pagination);
        clearError();
      }
    } catch (err) {
      handleError('Erro ao carregar movimentações', err);
    }
  }, [movementFilters, checkAuthentication, clearError, handleError]);

  const loadInitialData = useCallback(async () => {
    if (!checkAuthentication()) return;
    
    setLoading(true);
    try {
      await Promise.all([
        loadDashboardData(),
        loadCategories(),
        loadProducts()
      ]);
    } catch (err) {
      handleError('Erro ao carregar dados iniciais', err);
    } finally {
      setLoading(false);
    }
  }, [loadDashboardData, loadCategories, loadProducts, checkAuthentication, handleError]);

  // Funções de manipulação de categorias
  const handleCreateCategorySubmit = async () => {
    setLoading(true);
    try {
      const result = await handleCreateCategory(categoryForm);
      if (result.success) {
        setSuccessMessage('Categoria criada com sucesso!');
        setIsCreateCategoryModalOpen(false);
        resetCategoryForm();
        await loadCategories();
      } else {
        setError(result.message || 'Erro ao criar categoria');
      }
    } catch {
      setError('Erro inesperado ao criar categoria');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCategory = (category: Category) => {
    setCurrentCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description || '',
      isActive: category.isActive
    });
    setIsEditCategoryModalOpen(true);
  };

  const handleUpdateCategorySubmit = async () => {
    if (!currentCategory) return;

    setLoading(true);
    try {
      const result = await handleUpdateCategory(currentCategory.id, categoryForm);
      if (result.success) {
        setSuccessMessage('Categoria atualizada com sucesso!');
        setIsEditCategoryModalOpen(false);
        resetCategoryForm();
        await loadCategories();
      } else {
        setError(result.message || 'Erro ao atualizar categoria');
      }
    } catch {
      setError('Erro inesperado ao atualizar categoria');
    } finally {
      setLoading(false);
    }
  };

  // Funções de manipulação de produtos
  const handleCreateProductSubmit = async () => {
    setLoading(true);
    try {
      const result = await handleCreateProduct(productForm);
      if (result.success) {
        setSuccessMessage('Produto criado com sucesso!');
        setIsCreateProductModalOpen(false);
        resetProductForm();
        await loadProducts();
      } else {
        setError(result.message || 'Erro ao criar produto');
      }
    } catch {
      setError('Erro inesperado ao criar produto');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setCurrentProduct(product);
    setProductForm({
      code: product.code,
      name: product.name,
      description: product.description || '',
      categoryId: product.categoryId,
      unit: product.unit,
      minStock: product.minStock,
      maxStock: product.maxStock,
      currentStock: product.currentStock,
      unitPrice: Number(product.unitPrice),
      supplier: product.supplier || '',
      status: product.status
    });
    setIsEditProductModalOpen(true);
  };

  const handleUpdateProductSubmit = async () => {
    if (!currentProduct) return;

    setLoading(true);
    try {
      const result = await handleUpdateProduct(currentProduct.id, productForm);
      if (result.success) {
        setSuccessMessage('Produto atualizado com sucesso!');
        setIsEditProductModalOpen(false);
        resetProductForm();
        await loadProducts();
      } else {
        setError(result.message || 'Erro ao atualizar produto');
      }
    } catch {
      setError('Erro inesperado ao atualizar produto');
    } finally {
      setLoading(false);
    }
  };

  // Funções de manipulação de movimentações
  const handleCreateMovementSubmit = async () => {
    setLoading(true);
    try {
      let result;
      
      switch (movementForm.type) {
        case MovementType.ENTRY:
          result = await handleCreateStockEntry({
            productId: movementForm.productId,
            quantity: movementForm.quantity,
            unitPrice: movementForm.unitPrice,
            reason: movementForm.reason,
            description: movementForm.description
          });
          break;
        case MovementType.EXIT:
          result = await handleCreateStockExit({
            productId: movementForm.productId,
            quantity: movementForm.quantity,
            unitPrice: movementForm.unitPrice,
            reason: movementForm.reason,
            description: movementForm.description
          });
          break;
        case MovementType.ADJUSTMENT:
          result = await handleCreateStockAdjustment({
            productId: movementForm.productId,
            newQuantity: movementForm.newQuantity || 0,
            unitPrice: movementForm.unitPrice,
            reason: movementForm.reason,
            description: movementForm.description
          });
          break;
        default:
          setError('Tipo de movimentação inválido');
          return;
      }

      if (result.success) {
        setSuccessMessage('Movimentação registrada com sucesso!');
        setIsCreateMovementModalOpen(false);
        resetMovementForm();
        await Promise.all([loadMovements(), loadProducts(), loadDashboardData()]);
      } else {
        setError(result.message || 'Erro ao registrar movimentação');
      }
    } catch {
      setError('Erro inesperado ao registrar movimentação');
    } finally {
      setLoading(false);
    }
  };

  // Funções de exclusão
  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;

    setLoading(true);
    try {
      let result;
      if (itemToDelete.type === 'category') {
        result = await handleDeleteCategory(itemToDelete.id);
      } else {
        result = await handleDeleteProduct(itemToDelete.id);
      }

      if (result.success) {
        setSuccessMessage(`${itemToDelete.type === 'category' ? 'Categoria' : 'Produto'} excluído com sucesso!`);
        setIsDeleteModalOpen(false);
        setItemToDelete(null);
        if (itemToDelete.type === 'category') {
          await loadCategories();
        } else {
          await loadProducts();
        }
      } else {
        setError(result.error || `Erro ao excluir ${itemToDelete.type === 'category' ? 'categoria' : 'produto'}`);
      }
    } catch {
      setError(`Erro inesperado ao excluir ${itemToDelete.type === 'category' ? 'categoria' : 'produto'}`);
    } finally {
      setLoading(false);
    }
  };

  // Funções de reset de formulários
  const resetCategoryForm = () => {
    setCategoryForm({
      name: '',
      description: '',
      isActive: true
    });
    setCurrentCategory(null);
  };

  const resetProductForm = () => {
    setProductForm({
      code: '',
      name: '',
      description: '',
      categoryId: '',
      unit: 'UN',
      minStock: 0,
      maxStock: null,
      currentStock: 0,
      unitPrice: 0,
      supplier: '',
      status: ProductStatus.ACTIVE
    });
    setCurrentProduct(null);
  };

  const resetMovementForm = () => {
    setMovementForm({
      productId: '',
      type: MovementType.ENTRY,
      quantity: 0,
      newQuantity: 0,
      unitPrice: 0,
      reason: '',
      description: ''
    });
  };

  // Funções utilitárias
  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (date: Date | string | null | undefined): string => {
    if (!date) return 'N/A';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStockStatus = (currentStock: number, minStock: number) => {
    if (currentStock === 0) {
      return { color: 'red', icon: AlertCircle, label: 'Sem estoque' };
    } else if (currentStock <= minStock) {
      return { color: 'orange', icon: AlertTriangle, label: 'Estoque baixo' };
    } else {
      return { color: 'green', icon: PackageCheck, label: 'Estoque normal' };
    }
  };

  // Função para obter ícone de movimentação
  const getMovementIcon = (type: string) => {
    switch (type) {
      case MovementType.ENTRY: return <TrendingUp className="h-4 w-4 text-green-500" />;
      case MovementType.EXIT: return <TrendingDown className="h-4 w-4 text-red-500" />;
      case MovementType.ADJUSTMENT: return <Settings className="h-4 w-4 text-blue-500" />;
      default: return <ArrowUpDown className="h-4 w-4" />;
    }
  };

  // Efeitos
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (activeTab === 'categories') {
      loadCategories();
    } else if (activeTab === 'products') {
      loadProducts();
    } else if (activeTab === 'movements') {
      loadMovements();
    } else if (activeTab === 'dashboard') {
      loadDashboardData();
    }
  }, [activeTab, loadCategories, loadProducts, loadMovements, loadDashboardData]);

  return (
    <motion.div
      className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Page header */}
      <motion.div variants={itemVariants} className="mb-6">
        <h1 className="text-3xl font-bold text-stone-800 dark:text-white">Controle de Estoque</h1>
        <p className="text-stone-500 dark:text-gray-400 mt-1">Gerencie produtos, categorias e movimentações</p>
      </motion.div>

      {/* Mensagens de sucesso/erro */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-4"
          >
            <div className="p-4 border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800 rounded-lg">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800 dark:text-green-200">
                    {successMessage}
                  </p>
                </div>
                <div className="ml-auto pl-3">
                  <div className="-mx-1.5 -my-1.5">
                    <button
                      onClick={() => setSuccessMessage('')}
                      className="inline-flex rounded-md p-1.5 text-green-500 hover:bg-green-100 dark:hover:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 focus:ring-offset-green-50 dark:focus:ring-offset-green-900"
                    >
                      <span className="sr-only">Dismiss</span>
                      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-4"
          >
            <div className="p-4 border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 rounded-lg">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">
                    {error}
                  </p>
                </div>
                <div className="ml-auto pl-3">
                  <div className="-mx-1.5 -my-1.5">
                    <button
                      onClick={clearError}
                      className="inline-flex rounded-md p-1.5 text-red-500 hover:bg-red-100 dark:hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:ring-offset-red-50 dark:focus:ring-offset-red-900"
                    >
                      <span className="sr-only">Dismiss</span>
                      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900"
      >
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'dashboard' | 'categories' | 'products' | 'movements')} className="w-full">
          <TabsList className="grid w-full grid-cols-4 dark:bg-gray-800">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4" />
              <span>Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white">
              <Tag className="h-4 w-4" />
              <span>Categorias</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white">
              <Boxes className="h-4 w-4" />
              <span>Produtos</span>
            </TabsTrigger>
            <TabsTrigger value="movements" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white">
              <ArrowUpDown className="h-4 w-4" />
              <span>Movimentações</span>
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6 p-6">
            <motion.div variants={containerVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Cards de estatísticas */}
              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Total de Produtos</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold dark:text-white">{productStats?.totalProducts || 0}</div>
                    <p className="text-xs text-muted-foreground">
                      {productStats?.activeProducts || 0} ativos
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Valor Total do Estoque</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold dark:text-white">
                      {formatCurrency(productStats?.totalStockValue || 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Valor médio: {formatCurrency(productStats?.averageUnitPrice || 0)}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Estoque Baixo</CardTitle>
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-orange-500">
                      {productStats?.lowStockProducts || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Produtos com estoque baixo
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Produtos Inativos</CardTitle>
                    <PackageX className="h-4 w-4 text-red-500" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-500">
                      {productStats?.inactiveProducts || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Produtos desativados
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>

            {/* Produtos com estoque baixo */}
            {lowStockProducts.length > 0 && (
              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 dark:text-white">
                      <AlertTriangle className="h-5 w-5 text-orange-500" />
                      <span>Produtos com Estoque Baixo</span>
                    </CardTitle>
                    <CardDescription className="dark:text-gray-400">
                      Produtos que necessitam reposição urgente
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {lowStockProducts.map((product) => {
                        const stockStatus = getStockStatus(product.currentStock, product.minStock);
                        const StockIcon = stockStatus.icon;
                        
                        return (
                          <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg dark:border-gray-700">
                            <div className="flex items-center space-x-4">
                              <div className="p-2 rounded-lg bg-orange-100 dark:bg-orange-900/30">
                                <StockIcon className="h-4 w-4 text-orange-500" />
                              </div>
                              <div>
                                <h4 className="font-medium dark:text-white">{product.name}</h4>
                                <p className="text-sm text-muted-foreground">Código: {product.code}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium dark:text-gray-200">
                                Estoque: {product.currentStock} {product.unit}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                Mínimo: {product.minStock} {product.unit}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-6 p-6">
            <motion.div variants={itemVariants} className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Input
                  placeholder="Buscar categorias..."
                  value={categoryFilters.search || ''}
                  onChange={(e) => setCategoryFilters({ ...categoryFilters, search: e.target.value, page: 1 })}
                  className="w-80 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
                <Select
                  value={categoryFilters.isActive?.toString() || 'all'}
                  onValueChange={(value) => setCategoryFilters({ 
                    ...categoryFilters, 
                    isActive: value === 'all' ? undefined : value === 'true',
                    page: 1 
                  })}
                >
                  <SelectTrigger className="w-40 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                    <SelectItem value="all" className="dark:text-gray-300 dark:hover:bg-gray-700">Todos</SelectItem>
                    <SelectItem value="true" className="dark:text-gray-300 dark:hover:bg-gray-700">Ativos</SelectItem>
                    <SelectItem value="false" className="dark:text-gray-300 dark:hover:bg-gray-700">Inativos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                onClick={() => setIsCreateCategoryModalOpen(true)}
                className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Categoria
              </Button>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="dark:border-gray-700">
                        <TableHead className="dark:text-gray-300">Nome</TableHead>
                        <TableHead className="dark:text-gray-300">Descrição</TableHead>
                        <TableHead className="dark:text-gray-300">Produtos</TableHead>
                        <TableHead className="dark:text-gray-300">Status</TableHead>
                        <TableHead className="dark:text-gray-300">Criada em</TableHead>
                        <TableHead className="text-right dark:text-gray-300">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.map((category) => (
                        <TableRow key={category.id} className="dark:border-gray-700">
                          <TableCell className="font-medium dark:text-gray-200">{category.name}</TableCell>
                          <TableCell className="dark:text-gray-300">{category.description || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="dark:bg-gray-700 dark:text-gray-300">
                              {category._count?.products || 0} produtos
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={category.isActive ? "default" : "secondary"} className={category.isActive ? "bg-green-600 text-white dark:bg-green-600 dark:text-white" : "bg-gray-600 text-gray-300 dark:bg-gray-600 dark:text-gray-300"}>
                              {category.isActive ? 'Ativo' : 'Inativo'}
                            </Badge>
                          </TableCell>
                          <TableCell className="dark:text-gray-300">{formatDate(category.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end space-x-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditCategory(category)}
                                className="dark:text-gray-300 dark:hover:bg-gray-700"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setItemToDelete({
                                    type: 'category',
                                    id: category.id,
                                    name: category.name
                                  });
                                  setIsDeleteModalOpen(true);
                                }}
                                className="dark:text-gray-300 dark:hover:bg-gray-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
                <div className="flex items-center justify-between p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Mostrando {Math.min((categoryPagination.page - 1) * categoryPagination.limit + 1, categoryPagination.total)} até{' '}
                    {Math.min(categoryPagination.page * categoryPagination.limit, categoryPagination.total)} de{' '}
                    {categoryPagination.total} categorias
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCategoryFilters({ ...categoryFilters, page: categoryPagination.page - 1 })}
                      disabled={categoryPagination.page <= 1}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Anterior
                    </Button>
                    <div className="flex items-center justify-center min-w-[100px] px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md">
                      Página {categoryPagination.page} de {categoryPagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCategoryFilters({ ...categoryFilters, page: categoryPagination.page + 1 })}
                      disabled={categoryPagination.page >= categoryPagination.totalPages}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Products Tab - Corrigindo filtros */}
          <TabsContent value="products" className="space-y-6 p-6">
            <motion.div variants={itemVariants} className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Input
                  placeholder="Buscar produtos..."
                  value={productFilters.search || ''}
                  onChange={(e) => setProductFilters({ ...productFilters, search: e.target.value, page: 1 })}
                  className="w-80 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
                <Select
                  value={productFilters.status || 'all'}
                  onValueChange={(value) => setProductFilters({ 
                    ...productFilters, 
                    status: value === 'all' ? undefined : value as ProductStatus,
                    page: 1 
                  })}
                >
                  <SelectTrigger className="w-40 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                    <SelectItem value="all" className="dark:text-gray-300 dark:hover:bg-gray-700">Todos</SelectItem>
                    {Object.entries(ProductStatusDescriptions).map(([key, value]) => (
                      <SelectItem key={key} value={key} className="dark:text-gray-300 dark:hover:bg-gray-700">{value}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button 
                onClick={() => setIsCreateProductModalOpen(true)}
                className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Produto
              </Button>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="dark:border-gray-700">
                        <TableHead className="dark:text-gray-300">Código</TableHead>
                        <TableHead className="dark:text-gray-300">Nome</TableHead>
                        <TableHead className="dark:text-gray-300">Categoria</TableHead>
                        <TableHead className="dark:text-gray-300">Estoque</TableHead>
                        <TableHead className="dark:text-gray-300">Preço Unit.</TableHead>
                        <TableHead className="dark:text-gray-300">Valor Total</TableHead>
                        <TableHead className="dark:text-gray-300">Status</TableHead>
                        <TableHead className="text-right dark:text-gray-300">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product) => {
                        const stockStatus = getStockStatus(product.currentStock, product.minStock);
                        const StockIcon = stockStatus.icon;
                        
                        return (
                          <TableRow key={product.id} className="dark:border-gray-700">
                            <TableCell className="font-mono text-sm dark:text-gray-300">{product.code}</TableCell>
                            <TableCell className="font-medium dark:text-gray-200">{product.name}</TableCell>
                            <TableCell className="dark:text-gray-300">{product.category?.name || 'N/A'}</TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <StockIcon className={`h-4 w-4 ${stockStatus.color === 'red' ? 'text-red-500' : stockStatus.color === 'orange' ? 'text-orange-500' : 'text-green-500'}`} />
                                <span className="dark:text-gray-300">{product.currentStock} {product.unit}</span>
                              </div>
                            </TableCell>
                            <TableCell className="dark:text-gray-300">{formatCurrency(Number(product.unitPrice))}</TableCell>
                            <TableCell className="dark:text-gray-300">{formatCurrency(Number(product.totalValue || 0))}</TableCell>
                            <TableCell>
                              <Badge variant={product.status === ProductStatus.ACTIVE ? "default" : "secondary"} 
                                     className={product.status === ProductStatus.ACTIVE ? 
                                       "bg-green-600 text-white dark:bg-green-600 dark:text-white" : 
                                       "bg-gray-600 text-gray-300 dark:bg-gray-600 dark:text-gray-300"}>
                                {ProductStatusDescriptions[product.status] || product.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditProduct(product)}
                                  className="dark:text-gray-300 dark:hover:bg-gray-700"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setItemToDelete({
                                      type: 'product',
                                      id: product.id,
                                      name: product.name
                                    });
                                    setIsDeleteModalOpen(true);
                                  }}
                                  className="dark:text-gray-300 dark:hover:bg-gray-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
                <div className="flex items-center justify-between p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Mostrando {Math.min((productPagination.page - 1) * productPagination.limit + 1, productPagination.total)} até{' '}
                    {Math.min(productPagination.page * productPagination.limit, productPagination.total)} de{' '}
                    {productPagination.total} produtos
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductFilters({ ...productFilters, page: productPagination.page - 1 })}
                      disabled={productPagination.page <= 1}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Anterior
                    </Button>
                    <div className="flex items-center justify-center min-w-[100px] px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md">
                      Página {productPagination.page} de {productPagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductFilters({ ...productFilters, page: productPagination.page + 1 })}
                      disabled={productPagination.page >= productPagination.totalPages}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Movements Tab - Corrigindo filtros */}
          <TabsContent value="movements" className="space-y-6 p-6">
            <motion.div variants={itemVariants} className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Select
                  value={movementFilters.type || 'all'}
                  onValueChange={(value) => setMovementFilters({ 
                    ...movementFilters, 
                    type: value === 'all' ? undefined : value as MovementType,
                    page: 1 
                  })}
                >
                  <SelectTrigger className="w-40 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                    <SelectItem value="all" className="dark:text-gray-300 dark:hover:bg-gray-700">Todos</SelectItem>
                    {Object.entries(MovementTypeDescriptions).map(([key, value]) => (
                      <SelectItem key={key} value={key} className="dark:text-gray-300 dark:hover:bg-gray-700">{value}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button 
                onClick={() => setIsCreateMovementModalOpen(true)}
                className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Movimentação
              </Button>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="dark:border-gray-700">
                        <TableHead className="dark:text-gray-300">Data</TableHead>
                        <TableHead className="dark:text-gray-300">Produto</TableHead>
                        <TableHead className="dark:text-gray-300">Tipo</TableHead>
                        <TableHead className="dark:text-gray-300">Quantidade</TableHead>
                        <TableHead className="dark:text-gray-300">Valor Unit.</TableHead>
                        <TableHead className="dark:text-gray-300">Valor Total</TableHead>
                        <TableHead className="dark:text-gray-300">Motivo</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movements.map((movement) => {
                        return (
                          <TableRow key={movement.id} className="dark:border-gray-700">
                            <TableCell className="dark:text-gray-300">{formatDate(movement.createdAt)}</TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium dark:text-gray-200">{movement.product?.name}</div>
                                <div className="text-sm text-muted-foreground">{movement.product?.code}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                {getMovementIcon(movement.type)}
                                <span className="dark:text-gray-300">
                                  {MovementTypeDescriptions[movement.type as keyof typeof MovementTypeDescriptions] || movement.type}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="dark:text-gray-300">
                              {movement.type === MovementType.ADJUSTMENT ? 
                                `${movement.quantity > 0 ? '+' : ''}${movement.quantity}` : 
                                movement.quantity
                              } {movement.product?.unit}
                            </TableCell>
                            <TableCell className="dark:text-gray-300">
                              {movement.unitPrice ? formatCurrency(Number(movement.unitPrice)) : 'N/A'}
                            </TableCell>
                            <TableCell className="dark:text-gray-300">
                              {movement.totalValue ? formatCurrency(Number(movement.totalValue)) : 'N/A'}
                            </TableCell>
                            <TableCell className="dark:text-gray-300">{movement.reason || 'N/A'}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
                <div className="flex items-center justify-between p-4 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Mostrando {Math.min((movementPagination.page - 1) * movementPagination.limit + 1, movementPagination.total)} até{' '}
                    {Math.min(movementPagination.page * movementPagination.limit, movementPagination.total)} de{' '}
                    {movementPagination.total} movimentações
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMovementFilters({ ...movementFilters, page: movementPagination.page - 1 })}
                      disabled={movementPagination.page <= 1}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Anterior
                    </Button>
                    <div className="flex items-center justify-center min-w-[100px] px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md">
                      Página {movementPagination.page} de {movementPagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMovementFilters({ ...movementFilters, page: movementPagination.page + 1 })}
                      disabled={movementPagination.page >= movementPagination.totalPages}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Modal de Criação de Categoria */}
      <Dialog open={isCreateCategoryModalOpen} onOpenChange={setIsCreateCategoryModalOpen}>
        <DialogContent className="bg-white dark:bg-gray-800 dark:text-gray-100">
          <DialogHeader>
            <DialogTitle className="text-stone-900 dark:text-white">Nova Categoria</DialogTitle>
            <DialogDescription className="text-stone-600 dark:text-gray-400">
              Crie uma nova categoria para organizar seus produtos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Nome *</Label>
              <Input
                id="name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                placeholder="Nome da categoria"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Descrição</Label>
              <Textarea
                id="description"
                value={categoryForm.description || ''}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                placeholder="Descrição da categoria"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <Switch
                id="isActive"
                checked={categoryForm.isActive}
                onCheckedChange={(checked) => setCategoryForm({ ...categoryForm, isActive: checked })}
              />
              <Label htmlFor="isActive" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Categoria ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsCreateCategoryModalOpen(false)}
              className="border-stone-300 dark:border-gray-600 dark:text-gray-300"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleCreateCategorySubmit} 
              disabled={loading}
              className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
            >
              {loading ? 'Criando...' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Categoria */}
      <Dialog open={isEditCategoryModalOpen} onOpenChange={setIsEditCategoryModalOpen}>
        <DialogContent className="bg-white dark:bg-gray-800 dark:text-gray-100">
          <DialogHeader>
            <DialogTitle className="text-stone-900 dark:text-white">Editar Categoria</DialogTitle>
            <DialogDescription className="text-stone-600 dark:text-gray-400">
              Altere as informações da categoria.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Nome *</Label>
              <Input
                id="edit-name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                placeholder="Nome da categoria"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Descrição</Label>
              <Textarea
                id="edit-description"
                value={categoryForm.description || ''}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                placeholder="Descrição da categoria"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="flex items-center space-x-3 pt-2">
              <Switch
                id="edit-isActive"
                checked={categoryForm.isActive}
                onCheckedChange={(checked) => setCategoryForm({ ...categoryForm, isActive: checked })}
              />
              <Label htmlFor="edit-isActive" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Categoria ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsEditCategoryModalOpen(false)}
              className="border-stone-300 dark:border-gray-600 dark:text-gray-300"
            >
              Cancelar
            </Button>
            <Button 
              onClick={handleUpdateCategorySubmit} 
              disabled={loading}
              className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700"
            >
              {loading ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Criação de Produto - Corrigindo Select de Status */}
      <Dialog open={isCreateProductModalOpen} onOpenChange={setIsCreateProductModalOpen}>
        <DialogContent className="max-w-2xl bg-white dark:bg-gray-800 dark:text-gray-100">
          <DialogHeader>
            <DialogTitle className="text-stone-900 dark:text-white">Novo Produto</DialogTitle>
            <DialogDescription className="text-stone-600 dark:text-gray-400">
              Adicione um novo produto ao estoque.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="product-code" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Código *</Label>
              <Input
                id="product-code"
                value={productForm.code}
                onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                placeholder="Código do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-name" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Nome *</Label>
              <Input
                id="product-name"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                placeholder="Nome do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="product-description" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Descrição</Label>
              <Textarea
                id="product-description"
                value={productForm.description || ''}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                placeholder="Descrição do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-category" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Categoria *</Label>
              <Select
                value={productForm.categoryId}
                onValueChange={(value) => setProductForm({ ...productForm, categoryId: value })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {categories.filter(c => c.isActive).map((category) => (
                    <SelectItem key={category.id} value={category.id} className="dark:text-gray-300 dark:hover:bg-gray-700">
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-unit" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Unidade</Label>
              <Input
                id="product-unit"
                value={productForm.unit}
                onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                placeholder="UN, KG, L, etc."
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-minStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Estoque Mínimo</Label>
              <Input
                id="product-minStock"
                type="number"
                value={productForm.minStock || ''}
                onChange={(e) => setProductForm({ ...productForm, minStock: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-maxStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Estoque Máximo</Label>
              <Input
                id="product-maxStock"
                type="number"
                value={productForm.maxStock || ''}
                onChange={(e) => setProductForm({ ...productForm, maxStock: e.target.value ? Number(e.target.value) : null })}
                placeholder="Opcional"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-currentStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Estoque Atual</Label>
              <Input
                id="product-currentStock"
                type="number"
                value={productForm.currentStock || ''}
                onChange={(e) => setProductForm({ ...productForm, currentStock: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-unitPrice" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Preço Unitário</Label>
              <Input
                id="product-unitPrice"
                type="number"
                step="0.01"
                value={productForm.unitPrice || ''}
                onChange={(e) => setProductForm({ ...productForm, unitPrice: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0,00"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-supplier" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Fornecedor</Label>
              <Input
                id="product-supplier"
                value={productForm.supplier || ''}
                onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}
                placeholder="Nome do fornecedor"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-status" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Status</Label>
              <Select
                value={productForm.status}
                onValueChange={(value) => setProductForm({ ...productForm, status: value as ProductStatus })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {Object.entries(ProductStatusDescriptions).map(([key, value]) => (
                    <SelectItem key={key} value={key} className="dark:text-gray-300 dark:hover:bg-gray-700">{value}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateProductModalOpen(false)} className="border-stone-300 dark:border-gray-600 dark:text-gray-300">
              Cancelar
            </Button>
            <Button onClick={handleCreateProductSubmit} disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700">
              {loading ? 'Criando...' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Produto - Corrigindo Select de Status */}
      <Dialog open={isEditProductModalOpen} onOpenChange={setIsEditProductModalOpen}>
        <DialogContent className="max-w-2xl bg-white dark:bg-gray-800 dark:text-gray-100">
          <DialogHeader>
            <DialogTitle className="text-stone-900 dark:text-white">Editar Produto</DialogTitle>
            <DialogDescription className="text-stone-600 dark:text-gray-400">
              Altere as informações do produto.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-product-code" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Código *</Label>
              <Input
                id="edit-product-code"
                value={productForm.code}
                onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                placeholder="Código do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-name" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Nome *</Label>
              <Input
                id="edit-product-name"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                placeholder="Nome do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="edit-product-description" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Descrição</Label>
              <Textarea
                id="edit-product-description"
                value={productForm.description || ''}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                placeholder="Descrição do produto"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-category" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Categoria *</Label>
              <Select
                value={productForm.categoryId}
                onValueChange={(value) => setProductForm({ ...productForm, categoryId: value })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {categories.filter(c => c.isActive).map((category) => (
                    <SelectItem key={category.id} value={category.id} className="dark:text-gray-300 dark:hover:bg-gray-700">
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-unit" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Unidade</Label>
              <Input
                id="edit-product-unit"
                value={productForm.unit}
                onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                placeholder="UN, KG, L, etc."
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-minStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Estoque Mínimo</Label>
              <Input
                id="edit-product-minStock"
                type="number"
                value={productForm.minStock || ''}
                onChange={(e) => setProductForm({ ...productForm, minStock: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-maxStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Estoque Máximo</Label>
              <Input
                id="edit-product-maxStock"
                type="number"
                value={productForm.maxStock || ''}
                onChange={(e) => setProductForm({ ...productForm, maxStock: e.target.value ? Number(e.target.value) : null })}
                placeholder="Opcional"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-unitPrice" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Preço Unitário</Label>
              <Input
                id="edit-product-unitPrice"
                type="number"
                step="0.01"
                value={productForm.unitPrice || ''}
                onChange={(e) => setProductForm({ ...productForm, unitPrice: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0,00"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-supplier" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Fornecedor</Label>
              <Input
                id="edit-product-supplier"
                value={productForm.supplier || ''}
                onChange={(e) => setProductForm({ ...productForm, supplier: e.target.value })}
                placeholder="Nome do fornecedor"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-status" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Status</Label>
              <Select
                value={productForm.status}
                onValueChange={(value) => setProductForm({ ...productForm, status: value as ProductStatus })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {Object.entries(ProductStatusDescriptions).map(([key, value]) => (
                    <SelectItem key={key} value={key} className="dark:text-gray-300 dark:hover:bg-gray-700">{value}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditProductModalOpen(false)} className="border-stone-300 dark:border-gray-600 dark:text-gray-300">
              Cancelar
            </Button>
            <Button onClick={handleUpdateProductSubmit} disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700">
              {loading ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Criação de Movimentação */}
      <Dialog open={isCreateMovementModalOpen} onOpenChange={setIsCreateMovementModalOpen}>
        <DialogContent className="bg-white dark:bg-gray-800 dark:text-gray-100">
          <DialogHeader>
            <DialogTitle className="text-stone-900 dark:text-white">Nova Movimentação</DialogTitle>
            <DialogDescription className="text-stone-600 dark:text-gray-400">
              Registre uma movimentação de estoque.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="movement-product" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Produto *</Label>
              <Select
                value={movementForm.productId}
                onValueChange={(value) => setMovementForm({ ...movementForm, productId: value })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue placeholder="Selecione um produto" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {products.filter(p => p.status === 'ACTIVE').map((product) => (
                    <SelectItem key={product.id} value={product.id} className="dark:text-gray-300 dark:hover:bg-gray-700">
                      {product.code} - {product.name} (Estoque: {product.currentStock})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="movement-type" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Tipo de Movimentação *</Label>
              <Select
                value={movementForm.type}
                onValueChange={(value) => setMovementForm({ ...movementForm, type: value as MovementType })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  {Object.entries(MovementTypeDescriptions).map(([key, value]) => (
                    <SelectItem key={key} value={key} className="dark:text-gray-300 dark:hover:bg-gray-700">{value}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {movementForm.type === MovementType.ADJUSTMENT ? (
              <div className="space-y-2">
                <Label htmlFor="movement-newQuantity" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Nova Quantidade *</Label>
                <Input
                  id="movement-newQuantity"
                  type="number"
                  value={movementForm.newQuantity || ''}
                  onChange={(e) => setMovementForm({ ...movementForm, newQuantity: e.target.value ? Number(e.target.value) : 0 })}
                  placeholder="0"
                  className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="movement-quantity" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Quantidade *</Label>
                <Input
                  id="movement-quantity"
                  type="number"
                  value={movementForm.quantity || ''}
                  onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value ? Number(e.target.value) : 0 })}
                  placeholder="0"
                  className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="movement-unitPrice" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Preço Unitário</Label>
              <Input
                id="movement-unitPrice"
                type="number"
                step="0.01"
                value={movementForm.unitPrice || ''}
                onChange={(e) => setMovementForm({ ...movementForm, unitPrice: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0,00"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="movement-reason" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Motivo *</Label>
              <Input
                id="movement-reason"
                value={movementForm.reason}
                onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                placeholder="Motivo da movimentação"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="movement-description" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Descrição</Label>
              <Textarea
                id="movement-description"
                value={movementForm.description || ''}
                onChange={(e) => setMovementForm({ ...movementForm, description: e.target.value })}
                placeholder="Descrição adicional"
                className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateMovementModalOpen(false)} className="border-stone-300 dark:border-gray-600 dark:text-gray-300">
              Cancelar
            </Button>
            <Button onClick={handleCreateMovementSubmit} disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700">
              {loading ? 'Registrando...' : 'Registrar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir {itemToDelete?.type === 'category' ? 'a categoria' : 'o produto'}{' '}
              <span className="font-medium">&quot;{itemToDelete?.name}&quot;</span>?
              Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm} disabled={loading}>
              {loading ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default StockPage;