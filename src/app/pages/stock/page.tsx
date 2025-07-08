"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Plus,
  Edit,
  Trash2,
  TrendingUp,
  BarChart3,
  Tag,
  Boxes,
} from 'lucide-react';

// Importações dos componentes UI
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Label } from '@/components/ui/label';

// Importações dos types
import {
  Category,
  CategoryFilters,
  CreateCategoryRequest,
} from '@/types/stock/category.type';
import {
  Product,
  ProductFilters,
  CreateProductRequest,  
} from '@/types/stock/product.type';
import {
  ProductStatus,
} from '@/types/api/enums.type';

// Importações dos services
import {
  getCategories,
  handleCreateCategory,
  handleUpdateCategory,
  handleDeleteCategory
} from '@/servers/category/category.actions';
import {
  getProducts,  
  handleCreateProduct,
  handleUpdateProduct,
  handleDeleteProduct
} from '@/servers/product/product.actions';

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
  const [activeTab, setActiveTab] = useState<'dashboard' | 'categories' | 'products'>('dashboard');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [initialDataLoaded, setInitialDataLoaded] = useState<boolean>(false);

  // Estados dos dados
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Estados de modais e formulários
  const [isCreateCategoryModalOpen, setIsCreateCategoryModalOpen] = useState(false);
  const [isCreateProductModalOpen, setIsCreateProductModalOpen] = useState(false);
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
  const [dateFilter, setDateFilter] = useState({
    startDate: '',
    endDate: ''
  });

  // Estados de paginação
  const [categoryPagination, setCategoryPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [productPagination, setProductPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [filteredProductsPagination, setFilteredProductsPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1
  });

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
    currentStock: 0,
    unitPrice: 0,
    supplier: '',
    status: ProductStatus.ACTIVE,
    
  });

  // Funções auxiliares com useCallback
  const handleError = useCallback((message: string, err: unknown) => {
    console.error(`${message}:`, err);
    setError(message);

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
  }, []);  // Funções de carregamento de dados
  const loadDashboardData = useCallback(async () => {
    if (!checkAuthentication()) return;

    try {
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

  const loadFilteredProducts = useCallback(async () => {
    if (!checkAuthentication() || (!dateFilter.startDate && !dateFilter.endDate)) {
      setFilteredProducts([]);
      setFilteredProductsPagination({ total: 0, page: 1, limit: 10, totalPages: 1 });
      return;
    }

    try {
      const filters: ProductFilters = {
        page: filteredProductsPagination.page,
        limit: 10
      };

      const result = await getProducts(filters);
      if (result) {
        // Filtrar produtos localmente por data de criação
        const filteredByDate = result.products.filter(product => {
          if (!product.createdAt) return false;

          const productDate = new Date(product.createdAt);
          const startDate = dateFilter.startDate ? new Date(dateFilter.startDate) : null;
          const endDate = dateFilter.endDate ? new Date(dateFilter.endDate + 'T23:59:59') : null;

          if (startDate && productDate < startDate) return false;
          if (endDate && productDate > endDate) return false;

          return true;
        });

        setFilteredProducts(filteredByDate);
        setFilteredProductsPagination({
          ...result.pagination,
          total: filteredByDate.length,
          totalPages: Math.ceil(filteredByDate.length / 10)
        });
        clearError();
      }
    } catch (err) {
      handleError('Erro ao carregar produtos filtrados', err);
    }
  }, [checkAuthentication, clearError, handleError, dateFilter, filteredProductsPagination.page]);  const loadInitialData = useCallback(async () => {
    if (!checkAuthentication() || initialDataLoaded) return;

    setLoading(true);
    try {
      // Sempre carrega produtos e categorias, pois são necessários para o dashboard
      await Promise.all([
        loadCategories(),
        loadProducts()
      ]);
      // loadDashboardData é chamado após ter os dados básicos
      await loadDashboardData();
      setInitialDataLoaded(true);
    } catch (err) {
      handleError('Erro ao carregar dados iniciais', err);
    } finally {
      setLoading(false);
    }
  }, [loadDashboardData, loadCategories, loadProducts, checkAuthentication, handleError, initialDataLoaded]);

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

  // Adicione esta função para gerar código automático (após as outras funções utilitárias)
  const generateProductCode = useCallback((): string => {
    const timestamp = Date.now().toString().slice(-6); // Últimos 6 dígitos do timestamp
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0'); // 3 dígitos aleatórios
    return `PRD${timestamp}${random}`;
  }, []);

  // Modifique a função resetProductForm para incluir a geração do código
  const resetProductForm = useCallback(() => {
    setProductForm({
      code: generateProductCode(), // Gera código automaticamente
      name: '',
      description: '',
      categoryId: '',
      unit: 'UN',
      currentStock: 0,
      unitPrice: 0,
      supplier: '',
      status: ProductStatus.ACTIVE
    });
    setCurrentProduct(null);
  }, [generateProductCode]);

  // Funções utilitárias
  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };
  // Adicione esta função para calcular o valor total real do estoque somando todos os produtos
  const calculateTotalStockValue = useCallback((): number => {
    if (!products || products.length === 0) return 0;
    
    return products.reduce((total, product) => {
      // Garantir que os valores são números válidos
      const unitPrice = Number(product.unitPrice) || 0;
      const currentStock = Number(product.currentStock) || 0;
      const productTotalValue = unitPrice * currentStock;
      
      // Verificar se o resultado é um número válido
      if (isNaN(productTotalValue)) {
        console.warn('Valor inválido encontrado para produto:', product);
        return total;
      }
      
      return total + productTotalValue;
    }, 0);
  }, [products]);
  // Efeitos
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);  useEffect(() => {
    // Só recarrega dados específicos se já tiver carregado os dados iniciais
    if (!initialDataLoaded) return;
    
    if (activeTab === 'categories') {
      loadCategories();
    } else if (activeTab === 'products') {
      loadProducts();
    } else if (activeTab === 'dashboard') {
      loadDashboardData();
    }
  }, [activeTab, loadCategories, loadProducts, loadDashboardData, initialDataLoaded]);

  // Adicione este useEffect para recarregar dados quando o filtro mudar
  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadFilteredProducts();
    }
  }, [dateFilter, loadFilteredProducts, activeTab]);
  // Calcular total de produtos em estoque com verificação robusta
  const totalProdutosEmEstoque = useMemo(() => {
    if (!products || products.length === 0) return 0;
    
    return products.reduce((total, prod) => {
      const stock = Number(prod.currentStock) || 0;
      return total + stock;
    }, 0);
  }, [products]);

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
        <p className="text-stone-500 dark:text-gray-400 mt-1">Gerencie produtos e categorias</p>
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
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'dashboard' | 'categories' | 'products')} className="w-full">
          <TabsList className="grid w-full grid-cols-3 dark:bg-gray-800">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer">
              <BarChart3 className="h-4 w-4" />
              <span>Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer">
              <Tag className="h-4 w-4" />
              <span>Categorias</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer">
              <Boxes className="h-4 w-4" />
              <span>Produtos</span>
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6 p-6">
            <motion.div variants={containerVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card Total de Produtos */}
              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Total de Produtos</CardTitle>
                    <Package className="h-4 w-4 text-green-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold dark:text-white">{totalProdutosEmEstoque}</div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Card Valor Total do Estoque */}
              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Valor Total do Estoque</CardTitle>
                    <TrendingUp className="h-4 w-4 text-green-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold dark:text-white">
                      {formatCurrency(calculateTotalStockValue())}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Card Total de Categorias */}
              <motion.div variants={itemVariants}>
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium dark:text-gray-200">Total de Categorias</CardTitle>
                    <Tag className="h-4 w-4 text-green-400" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold dark:text-white">{categories.length}</div>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>

            {/* Filtro por período */}
            <motion.div variants={itemVariants} className="mt-8">
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold dark:text-white">Filtrar Produtos por Período</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-4">
                    <div className="space-y-2">
                      <Label htmlFor="start-date" className="text-stone-700 dark:text-gray-300 text-sm font-medium">
                        Data Inicial:
                      </Label>
                      <Input
                        id="start-date"
                        type="date"
                        value={dateFilter.startDate}
                        onChange={(e) => setDateFilter({ ...dateFilter, startDate: e.target.value })}
                        className="w-48 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="end-date" className="text-stone-700 dark:text-gray-300 text-sm font-medium">
                        Data Final:
                      </Label>
                      <Input
                        id="end-date"
                        type="date"
                        value={dateFilter.endDate}
                        onChange={(e) => setDateFilter({ ...dateFilter, endDate: e.target.value })}
                        className="w-48 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    {(dateFilter.startDate || dateFilter.endDate) && (
                      <div className="pt-6">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setDateFilter({ startDate: '', endDate: '' });
                            setFilteredProductsPagination({ total: 0, page: 1, limit: 10, totalPages: 1 });
                          }}
                          className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
                        >
                          Limpar Filtro
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Lista de produtos filtrados */}
            {(dateFilter.startDate || dateFilter.endDate) && (
              <motion.div variants={itemVariants} className="mt-6">
                <Card className="dark:bg-gray-800 dark:border-gray-700 shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg font-semibold dark:text-white text-center">
                      Produtos do Período
                      {dateFilter.startDate && dateFilter.endDate &&
                        ` (${dateFilter.startDate.split('-').reverse().join('/')} - ${dateFilter.endDate.split('-').reverse().join('/')})`
                      }
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    {filteredProducts.length > 0 ? (
                      <>
                        <Table>
                          <TableHeader>
                            <TableRow className="dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Código</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Nome</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Categoria</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Quantidade</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Preço Unit.</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Valor Total</TableHead>
                              <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Data de Adição</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredProducts.map((product) => (
                              <TableRow key={product.id} className="dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/70 transition-colors">
                                <TableCell className="font-mono text-sm dark:text-gray-300 text-center py-4">
                                  <div className="flex items-center justify-center">
                                    <Badge variant="outline" className="font-mono text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-700">
                                      {product.code}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell className="font-medium dark:text-gray-200 text-center py-4">
                                  <div className="flex items-center justify-center">
                                    <div className="flex items-center space-x-2">
                                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                      <span className="font-semibold">{product.name}</span>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell className="dark:text-gray-300 text-center py-4">
                                  <div className="flex justify-center">
                                    <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 px-3 py-1 rounded-full font-medium">
                                      {product.category?.name || 'N/A'}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center py-4">
                                  <div className="flex items-center justify-center space-x-2">
                                    <Package className="h-4 w-4 text-green-500" />
                                    <span className="dark:text-gray-300 font-medium">{product.currentStock}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="dark:text-gray-300 text-center py-4">
                                  <div className="flex justify-center">
                                    <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-700 font-semibold">
                                      {formatCurrency(Number(product.unitPrice))}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell className="dark:text-gray-300 text-center py-4">
                                  <div className="flex justify-center">
                                    <Badge variant="outline" className="bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-700 font-semibold">
                                      {formatCurrency(Number(product.unitPrice) * Number(product.currentStock || 0))}
                                    </Badge>
                                  </div>
                                </TableCell>
                                <TableCell className="dark:text-gray-300 text-center py-4">
                                  <div className="flex justify-center">
                                    {product.createdAt
                                      ? new Date(product.createdAt).toLocaleDateString('pt-BR')
                                      : '--'}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>

                        {/* Paginação melhorada para produtos filtrados */}
                        <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 gap-4">
                          <div className="text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
                            Mostrando {Math.min((filteredProductsPagination.page - 1) * filteredProductsPagination.limit + 1, filteredProductsPagination.total)} até{' '}
                            {Math.min(filteredProductsPagination.page * filteredProductsPagination.limit, filteredProductsPagination.total)} de{' '}
                            {filteredProductsPagination.total} produtos
                          </div>
                          <div className="flex items-center space-x-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setFilteredProductsPagination({ ...filteredProductsPagination, page: filteredProductsPagination.page - 1 })}
                              disabled={filteredProductsPagination.page <= 1}
                              className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                              </svg>
                              Anterior
                            </Button>
                            <div className="flex items-center justify-center min-w-[120px] px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm">
                              Página {filteredProductsPagination.page} de {filteredProductsPagination.totalPages}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setFilteredProductsPagination({ ...filteredProductsPagination, page: filteredProductsPagination.page + 1 })}
                              disabled={filteredProductsPagination.page >= filteredProductsPagination.totalPages}
                              className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              Próxima
                              <svg className="h-4 w-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="p-12 text-center">
                        <div className="flex flex-col items-center justify-center space-y-4">
                          <Package className="h-16 w-16 text-gray-400" />
                          <div className="space-y-2">
                            <p className="text-gray-500 dark:text-gray-400 font-medium text-lg">
                              {dateFilter.startDate || dateFilter.endDate
                                ? 'Nenhum produto encontrado no período selecionado.'
                                : 'Selecione um período para visualizar os produtos.'
                              }
                            </p>
                            <p className="text-gray-400 dark:text-gray-500 text-sm">
                              Ajuste as datas do filtro para encontrar produtos
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories" className="space-y-6 p-6">
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-4 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-none">
                  <Input
                    placeholder="Buscar categorias..."
                    value={categoryFilters.search || ''}
                    onChange={(e) => setCategoryFilters({ ...categoryFilters, search: e.target.value, page: 1 })}
                    className="w-full sm:w-80 pl-10 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>
              <Button
                onClick={() => {
                  setIsCreateCategoryModalOpen(true);
                }}
                className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 cursor-pointer"
                type="button"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Categoria
              </Button>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="dark:bg-gray-800 dark:border-gray-700 shadow-lg">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Nome da Categoria</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Quantidade de Produtos</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.length > 0 ? (
                        categories.map((category) => (
                          <TableRow key={category.id} className="dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/70 transition-colors">
                            <TableCell className="font-medium dark:text-gray-200 text-center py-4">
                              <div className="flex items-center justify-center">
                                <div className="flex items-center space-x-2">
                                  <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
                                  <span>{category.name}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-center py-4">
                              <div className="flex justify-center">
                                <Badge
                                  variant="secondary"
                                  className="bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300 px-3 py-1 rounded-full font-medium"
                                >
                                  {category._count?.products || 0} produtos
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="text-center py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditCategory(category)}
                                  className="hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400 transition-all duration-200 cursor-pointer"
                                  type="button"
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
                                  className="hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-all duration-200 cursor-pointer"
                                  type="button"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center py-8">
                            <div className="flex flex-col items-center justify-center space-y-3">
                              <Tag className="h-12 w-12 text-gray-400" />
                              <p className="text-gray-500 dark:text-gray-400 font-medium">
                                Nenhuma categoria encontrada
                              </p>
                              <p className="text-gray-400 dark:text-gray-500 text-sm">
                                Crie sua primeira categoria para começar
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>

                {/* Paginação melhorada */}
                <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 gap-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
                    Mostrando {Math.min((categoryPagination.page - 1) * categoryPagination.limit + 1, categoryPagination.total)} até{' '}
                    {Math.min(categoryPagination.page * categoryPagination.limit, categoryPagination.total)} de{' '}
                    {categoryPagination.total} categorias
                  </div>
                  <div className="flex items-center space-x-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCategoryFilters({ ...categoryFilters, page: categoryPagination.page - 1 })}
                      disabled={categoryPagination.page <= 1}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      type="button"
                    >
                      <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      Anterior
                    </Button>
                    <div className="flex items-center justify-center min-w-[120px] px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm">
                      Página {categoryPagination.page} de {categoryPagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCategoryFilters({ ...categoryFilters, page: categoryPagination.page + 1 })}
                      disabled={categoryPagination.page >= categoryPagination.totalPages}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      type="button"
                    >
                      Próxima
                      <svg className="h-4 w-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Products Tab */}
          <TabsContent value="products" className="space-y-6 p-6">
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center space-x-4 w-full sm:w-auto">
                <div className="relative flex-1 sm:flex-none">
                  <Input
                    placeholder="Buscar produtos..."
                    value={productFilters.search || ''}
                    onChange={(e) => setProductFilters({ ...productFilters, search: e.target.value, page: 1 })}
                    className="w-full sm:w-80 pl-10 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>
              <Button
                onClick={() => {
                  resetProductForm();
                  setIsCreateProductModalOpen(true);
                }}
                className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 text-white font-medium px-6 py-2 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo Produto
              </Button>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="dark:bg-gray-800 dark:border-gray-700 shadow-lg">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Código</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Nome</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Categoria</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Quantidade</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Preço Unit.</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Valor Total</TableHead>
                        <TableHead className="dark:text-gray-300 font-semibold text-center py-4">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.length > 0 ? (
                        products.map((product) => (
                          <TableRow key={product.id} className="dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/70 transition-colors">
                            <TableCell className="font-mono text-sm dark:text-gray-300 text-center py-4">
                              <div className="flex items-center justify-center">
                                <Badge variant="outline" className="font-mono text-xs bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-700">
                                  {product.code}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="font-medium dark:text-gray-200 text-center py-4">
                              <div className="flex items-center justify-center">
                                <div className="flex items-center space-x-2">
                                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                  <span className="font-semibold">{product.name}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="dark:text-gray-300 text-center py-4">
                              <div className="flex justify-center">
                                <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 px-3 py-1 rounded-full font-medium">
                                  {product.category?.name || 'N/A'}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="text-center py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <Package className="h-4 w-4 text-green-500" />
                                <span className="dark:text-gray-300 font-medium">{product.currentStock}</span>
                              </div>
                            </TableCell>
                            <TableCell className="dark:text-gray-300 text-center py-4">
                              <div className="flex justify-center">
                                <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-700 font-semibold">
                                  {formatCurrency(Number(product.unitPrice))}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="dark:text-gray-300 text-center py-4">
                              <div className="flex justify-center">
                                <Badge variant="outline" className="bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 border-orange-200 dark:border-orange-700 font-semibold">
                                  {formatCurrency(Number(product.unitPrice) * Number(product.currentStock || 0))}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="text-center py-4">
                              <div className="flex items-center justify-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditProduct(product)}
                                  className="hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 dark:text-blue-400 transition-all duration-200 cursor-pointer"
                                  type="button"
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
                                  className="hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition-all duration-200 cursor-pointer"
                                  type="button"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8">
                            <div className="flex flex-col items-center justify-center space-y-3">
                              <Package className="h-12 w-12 text-gray-400" />
                              <p className="text-gray-500 dark:text-gray-400 font-medium">
                                Nenhum produto encontrado
                              </p>
                              <p className="text-gray-400 dark:text-gray-500 text-sm">
                                Crie seu primeiro produto para começar
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>

                {/* Paginação melhorada para produtos */}
                <div className="flex flex-col sm:flex-row items-center justify-between p-6 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 gap-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
                    Mostrando {Math.min((productPagination.page - 1) * productPagination.limit + 1, productPagination.total)} até{' '}
                    {Math.min(productPagination.page * productPagination.limit, productPagination.total)} de{' '}
                    {productPagination.total} produtos
                  </div>
                  <div className="flex items-center space-x-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductFilters({ ...productFilters, page: productPagination.page - 1 })}
                      disabled={productPagination.page <= 1}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      type="button"
                    >
                      <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      Anterior
                    </Button>
                    <div className="flex items-center justify-center min-w-[120px] px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm">
                      Página {productPagination.page} de {productPagination.totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductFilters({ ...productFilters, page: productPagination.page + 1 })}
                      disabled={productPagination.page >= productPagination.totalPages}
                      className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      type="button"
                    >
                      Próxima
                      <svg className="h-4 w-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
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
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateCategoryModalOpen(false)}
              className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateCategorySubmit}
              disabled={loading}
              className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer"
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
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditCategoryModalOpen(false)}
              className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleUpdateCategorySubmit}
              disabled={loading}
              className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer"
            >
              {loading ? 'Atualizando...' : 'Atualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Criação de Produto */}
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
              <div className="flex space-x-2">
                <Input
                  id="product-code"
                  value={productForm.code}
                  onChange={(e) => setProductForm({ ...productForm, code: e.target.value })}
                  placeholder="Código do produto"
                  className="dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProductForm({ ...productForm, code: generateProductCode() })}
                  className="px-3 dark:border-gray-600 dark:text-gray-300 cursor-pointer"
                  title="Gerar novo código"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </Button>
              </div>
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
            <div className="space-y-2">
              <Label htmlFor="product-category" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Categoria *</Label>
              <Select
                value={productForm.categoryId}
                onValueChange={(value) => setProductForm({ ...productForm, categoryId: value })}
              >
                <SelectTrigger className="dark:border-gray-600 dark:bg-gray-700 dark:text-white cursor-pointer">
                  <SelectValue placeholder="Selecione uma categoria" />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300">
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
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
              <Label htmlFor="product-currentStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Quantidade</Label>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateProductModalOpen(false)} className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer">
              Cancelar
            </Button>
            <Button onClick={handleCreateProductSubmit} disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer">
              {loading ? 'Criando...' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Edição de Produto */}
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
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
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
              <Label htmlFor="edit-product-currentStock" className="text-stone-700 dark:text-gray-300 text-sm font-medium">Quantidade</Label>
              <Input
                id="edit-product-currentStock"
                type="number"
                value={productForm.currentStock || ''}
                onChange={(e) => setProductForm({ ...productForm, currentStock: e.target.value ? Number(e.target.value) : 0 })}
                placeholder="0"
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditProductModalOpen(false)} className="border-stone-300 dark:border-gray-600 dark:text-gray-300 cursor-pointer">
              Cancelar
            </Button>
            <Button onClick={handleUpdateProductSubmit} disabled={loading} className="bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-700 cursor-pointer">
              {loading ? 'Atualizando...' : 'Atualizar'}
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
              Tem certeza que deseja excluir {itemToDelete?.name}?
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