import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  HardDrive,
  LucideIcon,
  MemoryStick,
  Monitor,
  Zap,
} from 'lucide-react';
import { ComponentCategory, PcBuild } from '../types/hardware';

export interface CategoryMeta {
  id: ComponentCategory;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'cpu', label: 'Процессор', shortLabel: 'CPU', icon: Cpu },
  { id: 'gpu', label: 'Видеокарта', shortLabel: 'GPU', icon: Monitor },
  { id: 'motherboard', label: 'Материнская плата', shortLabel: 'Плата', icon: CircuitBoard },
  { id: 'ram', label: 'Оперативная память', shortLabel: 'ОЗУ', icon: MemoryStick },
  { id: 'cooler', label: 'Охлаждение', shortLabel: 'Кулер', icon: Fan },
  { id: 'storage', label: 'Накопители SSD / HDD', shortLabel: 'Диски', icon: HardDrive },
  { id: 'psu', label: 'Блок питания', shortLabel: 'БП', icon: Zap },
  { id: 'case', label: 'Корпус', shortLabel: 'Корпус', icon: Box },
];

export function getSelectedName(
  build: PcBuild,
  category: ComponentCategory,
  language: 'ru' | 'en' = 'ru'
): string | null {
  switch (category) {
    case 'cpu':
      return build.cpu?.shortName ?? null;
    case 'gpu':
      return build.gpu
        ? build.gpu.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')
        : null;
    case 'motherboard':
      return build.motherboard?.name ?? null;
    case 'ram':
      return build.ram
        ? `${build.ram.capacityGb} ${language === 'en' ? 'GB' : 'ГБ'} ${build.ram.memoryType}-${build.ram.speedMhz}`
        : null;
    case 'cooler':
      return build.cooler?.name ?? null;
    case 'storage':
      return build.storage?.name ?? null;
    case 'psu':
      return build.psu ? `${build.psu.brand} ${build.psu.wattage}W` : null;
    case 'case':
      return build.pcCase?.name ?? null;
  }
}

export function formatBuildAsText(
  build: PcBuild,
  estimatedWattageW: number,
  language: 'ru' | 'en' = 'ru'
): string {
  if (language === 'en') {
    return [
      'COSMOS PC — System Configuration',
      '----------------------------------------',
      `Processor:     ${build.cpu ? build.cpu.name : 'Not selected'}`,
      `Graphics Card: ${build.gpu ? build.gpu.name : 'Not selected'}`,
      `Motherboard:   ${build.motherboard ? build.motherboard.name : 'Not selected'}`,
      `Memory (RAM):  ${build.ram ? build.ram.name : 'Not selected'}`,
      `Cooling:       ${build.cooler ? build.cooler.name : 'Not selected'}`,
      `Storage:       ${build.storage ? build.storage.name : 'Not selected'}`,
      `Power Supply:  ${build.psu ? build.psu.name : 'Not selected'}`,
      `PC Case:       ${build.pcCase ? build.pcCase.name : 'Not selected'}`,
      '----------------------------------------',
      `Estimated Power Draw: ~${estimatedWattageW} W`,
    ].join('\n');
  }
  const lines = [
    'COSMOS PC — Конфигурация системы',
    '----------------------------------------',
    `Процессор:         ${build.cpu ? build.cpu.name : 'Не выбран'}`,
    `Видеокарта:        ${build.gpu ? build.gpu.name : 'Не выбрана'}`,
    `Материнская плата: ${build.motherboard ? build.motherboard.name : 'Не выбрана'}`,
    `ОЗУ:               ${build.ram ? build.ram.name : 'Не выбрана'}`,
    `Охлаждение:        ${build.cooler ? build.cooler.name : 'Не выбрано'}`,
    `Накопитель:        ${build.storage ? build.storage.name : 'Не выбран'}`,
    `Блок питания:      ${build.psu ? build.psu.name : 'Не выбран'}`,
    `Корпус:            ${build.pcCase ? build.pcCase.name : 'Не выбран'}`,
    '----------------------------------------',
    `Расчётное потребление: ~${estimatedWattageW} Вт`,
  ];
  return lines.join('\n');
}
