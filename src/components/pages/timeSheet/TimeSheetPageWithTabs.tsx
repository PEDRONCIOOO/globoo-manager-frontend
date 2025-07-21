"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Clock, BarChart3 } from "lucide-react";
import { Worker } from "@/types/worker/worker.type";
import { TimeSheet } from "@/types/timeSheet/timeSheet.type";

// Importar componentes UI
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Importar componentes existentes e novos
import TimeSheetTabContent from './TimeSheetTabContent';
import TimeSheetReportsTab from './TimeSheetReportsTab';

// Variantes para animação
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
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

// Props para o componente principal
interface TimeSheetPageWithTabsProps {
  initialWorkers: Worker[];
  initialWorkerTimeSheets: Record<string, TimeSheet[]>;
}

export default function TimeSheetPageWithTabs({ 
  initialWorkers, 
  initialWorkerTimeSheets 
}: TimeSheetPageWithTabsProps) {
  // Estado para controlar a aba ativa
  const [activeTab, setActiveTab] = useState<'control' | 'reports'>('control');

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-6 min-h-screen bg-stone-50 dark:bg-gray-950"
    >
      {/* Título da página */}
      <motion.div variants={itemVariants} className="mb-6">
        <h1 className="text-3xl font-bold text-stone-800 dark:text-white">
          Controle de Ponto
        </h1>
        <p className="text-stone-500 dark:text-gray-400 mt-1">
          Gerencie as entradas, saídas e relatórios dos funcionários.
        </p>
      </motion.div>

      {/* Container principal com abas */}
      <motion.div
        variants={itemVariants}
        className="bg-white rounded-xl shadow-lg overflow-hidden border border-stone-100 dark:border-gray-800 dark:bg-gray-900"
      >
        <Tabs 
          value={activeTab} 
          onValueChange={(value) => setActiveTab(value as 'control' | 'reports')} 
          className="w-full"
        >
          {/* Lista de abas */}
          <TabsList className="grid w-full grid-cols-2 dark:bg-gray-800">
            <TabsTrigger 
              value="control" 
              className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer"
            >
              <Clock className="h-4 w-4" />
              <span>Controle de Ponto</span>
            </TabsTrigger>
            <TabsTrigger 
              value="reports" 
              className="flex items-center space-x-2 dark:text-gray-300 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white cursor-pointer"
            >
              <BarChart3 className="h-4 w-4" />
              <span>Relatórios</span>
            </TabsTrigger>
          </TabsList>          
          {/* Conteúdo da aba de Controle de Ponto (funcionalidade atual) */}
          <TabsContent value="control" className="mt-0">
            <TimeSheetTabContent 
              initialWorkers={initialWorkers}
              initialWorkerTimeSheets={initialWorkerTimeSheets}
              isActive={activeTab === 'control'}
            />
          </TabsContent>

          {/* Conteúdo da aba de Relatórios (nova funcionalidade) */}
          <TabsContent value="reports" className="mt-0">
            <TimeSheetReportsTab 
              initialWorkers={initialWorkers}
            />
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
