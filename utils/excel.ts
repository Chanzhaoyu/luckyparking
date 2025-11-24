import * as XLSX from 'xlsx';
import { User, Cycle } from '../types';
import { generateId } from './lottery';

// Import Users from Excel
// Expected format: Column A = Name, Column B (Optional) = Department
export const importUsersFromExcel = async (file: File): Promise<User[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 }); // Array of arrays

        const users: User[] = [];
        // Skip header row if it looks like a header
        let startIndex = 0;
        if (jsonData.length > 0 && Array.isArray(jsonData[0])) {
            const firstRow = jsonData[0] as string[];
            if (typeof firstRow[0] === 'string' && (firstRow[0].includes('姓名') || firstRow[0].toLowerCase().includes('name'))) {
                startIndex = 1;
            }
        }

        for (let i = startIndex; i < jsonData.length; i++) {
          const row = jsonData[i] as string[];
          if (row && row[0]) {
            users.push({
              id: generateId(),
              name: String(row[0]).trim(),
              department: row[1] ? String(row[1]).trim() : undefined,
            });
          }
        }
        resolve(users);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsBinaryString(file);
  });
};

// Export Current Users to Excel
export const exportUsersToExcel = (users: User[]) => {
    const data = [['姓名', '部门']];
    users.forEach(u => {
        data.push([u.name, u.department || '']);
    });

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "人员名单");
    XLSX.writeFile(wb, `Users_Export_${new Date().toISOString().slice(0,10)}.xlsx`);
};

// Export Cycle History to Excel
export const exportHistoryToExcel = (cycles: Cycle[]) => {
  const data: any[] = [];

  // Header
  data.push(['周期名称', '开始时间', '结束时间', '轮次', '抽奖时间', '工号/ID', '姓名', '部门']);

  cycles.forEach(cycle => {
    cycle.rounds.forEach((round, roundIndex) => {
      round.winners.forEach(winner => {
        data.push([
          cycle.name,
          new Date(cycle.startDate).toLocaleString(),
          cycle.endDate ? new Date(cycle.endDate).toLocaleString() : '进行中',
          `第 ${roundIndex + 1} 轮`,
          new Date(round.timestamp).toLocaleString(),
          winner.id,
          winner.name,
          winner.department || '-'
        ]);
      });
    });
  });

  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "抽奖记录");
  XLSX.writeFile(wb, `LuckyParking_Report_${new Date().toISOString().slice(0,10)}.xlsx`);
};

// Export Template for User Import
export const downloadUserTemplate = () => {
    const data = [
        ['姓名', '部门 (可选)'],
        ['张三', '技术部'],
        ['李四', '市场部'],
        ['Wang Wu', 'HR']
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "人员导入模板");
    XLSX.writeFile(wb, "Users_Template.xlsx");
}