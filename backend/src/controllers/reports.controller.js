const reportService = require('../services/report.service');
const { success } = require('../utils/apiResponse');

exports.getDashboard = async (req, res, next) => {
  try {
    const data = await reportService.getDashboard();
    return success(res, data, 'Dashboard data fetched');
  } catch (err) { next(err); }
};

exports.getProfitLoss = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ success: false, message: 'startDate and endDate are required' });
    }
    const data = await reportService.getProfitLoss(startDate, endDate);
    return success(res, data, 'Profit & Loss report fetched');
  } catch (err) { next(err); }
};

exports.getTailorPerformance = async (req, res, next) => {
  try {
    const { startDate, endDate, tailorId, year, month } = req.query;
    const data = await reportService.getTailorPerformance(startDate, endDate, tailorId, year, month);
    return success(res, data, 'Tailor performance fetched');
  } catch (err) { next(err); }
};

exports.getInventoryReport = async (req, res, next) => {
  try {
    const { startDate, endDate, lotId } = req.query;
    const data = await reportService.getInventoryReport(startDate, endDate, lotId);
    return success(res, data, 'Inventory report fetched');
  } catch (err) { next(err); }
};

exports.getFilterOptions = async (req, res, next) => {
  try {
    const [tailors, lots] = await Promise.all([
      reportService.getAllTailors(),
      reportService.getAllLots(),
    ]);
    return success(res, { tailors, lots }, 'Filter options fetched');
  } catch (err) { next(err); }
};

exports.getOrdersByLot = async (req, res, next) => {
  try {
    const { lotId, startDate, endDate } = req.query;
    if (!lotId) {
      return res.status(400).json({ success: false, message: 'lotId is required' });
    }
    const data = await reportService.getOrdersByLot(lotId, startDate, endDate);
    return success(res, data, 'Orders by lot fetched');
  } catch (err) { next(err); }
};

exports.getMonthlyProfit = async (req, res, next) => {
  try {
    const { year, month, startDate, endDate, period } = req.query;
    
    let filterStartDate, filterEndDate;
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    
    if (startDate && endDate) {
      filterStartDate = new Date(startDate);
      filterEndDate = new Date(endDate);
    } else if (period && year) {
      const yearNum = parseInt(year);
      const startOfYear = new Date(yearNum, 0, 1);
      const endOfYear = new Date(yearNum, 11, 31, 23, 59, 59);
      
      switch (period) {
        case '5days':
          filterEndDate = new Date();
          filterStartDate = new Date();
          filterStartDate.setDate(filterStartDate.getDate() - 5);
          break;
        case '1week':
          filterEndDate = new Date();
          filterStartDate = new Date();
          filterStartDate.setDate(filterStartDate.getDate() - 7);
          break;
        case '1month':
          filterStartDate = new Date(currentYear, currentMonth, 1);
          filterEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
          break;
        case '1year':
          filterStartDate = startOfYear;
          filterEndDate = endOfYear;
          break;
        default:
          filterStartDate = new Date(currentYear, currentMonth, 1);
          filterEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);
      }
    } else if (year && month) {
      filterStartDate = new Date(year, month - 1, 1);
      filterEndDate = new Date(year, month, 0, 23, 59, 59);
    } else {
      const defaultYear = currentYear;
      const defaultMonth = currentMonth;
      filterStartDate = new Date(defaultYear, defaultMonth, 1);
      filterEndDate = new Date(defaultYear, defaultMonth + 1, 0, 23, 59, 59);
    }
    
    const data = await reportService.getProfitByDateRange(filterStartDate, filterEndDate);
    return success(res, data, 'Profit report fetched');
  } catch (err) { next(err); }
};
