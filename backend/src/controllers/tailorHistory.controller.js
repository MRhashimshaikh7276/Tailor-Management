const db = require('../models');
const { success, created, notFound, paginated } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { Op } = require('sequelize');

let dateFns;
try {
    dateFns = require('date-fns');
} catch (e) {
    console.warn('date-fns not installed, using fallback');
}

const format = dateFns ? dateFns.format : (d, f) => d.toISOString().split('T')[0];
const startOfWeek = dateFns ? dateFns.startOfWeek : (d) => { const s = new Date(d); s.setDate(s.getDate() - s.getDay()); s.setHours(0, 0, 0, 0); return s; };
const endOfWeek = dateFns ? dateFns.endOfWeek : (d) => { const e = new Date(d); e.setDate(e.getDate() + (6 - e.getDay())); e.setHours(23, 59, 59, 999); return e; };
const subWeeks = dateFns ? dateFns.subWeeks : (d, w) => { const s = new Date(d); s.setDate(s.getDate() - (w * 7)); return s; };
const subMonths = dateFns ? dateFns.subMonths : (d, m) => { const s = new Date(d); s.setMonth(s.getMonth() - m); return s; };
const startOfMonth = dateFns ? dateFns.startOfMonth : (d) => { const s = new Date(d); s.setDate(1); s.setHours(0, 0, 0, 0); return s; };
const endOfMonth = dateFns ? dateFns.endOfMonth : (d) => { const e = new Date(d); e.setMonth(e.getMonth() + 1); e.setDate(0); e.setHours(23, 59, 59, 999); return e; };

exports.getTailorHistory = async (req, res, next) => {
    try {
        const { tailorId } = req.params;
        const tailorIdNum = parseInt(tailorId);

        if (isNaN(tailorIdNum)) {
            return res.status(400).json({ success: false, message: 'Invalid tailor ID' });
        }

        const tailor = await db.User.findOne({
            where: { id: tailorIdNum, role: 'tailor' },
            attributes: ['id', 'name', 'phone', 'email']
        });

        if (!tailor) return notFound(res, 'Tailor not found');

        const pendingPaymentsQuery = await db.TailorPayment.findAll({
            where: { tailorId: tailorIdNum },
            attributes: ['type', 'amount'],
            raw: true
        });

        const totalAdvance = pendingPaymentsQuery
            .filter(p => p.type === 'advance')
            .reduce((sum, p) => sum + Number(p.amount), 0);

        const totalSettlement = pendingPaymentsQuery
            .filter(p => p.type === 'settlement' || p.type === 'payment')
            .reduce((sum, p) => sum + Number(p.amount), 0);

        const [totalAssigned, totalCompleted, completedLaborCost] = await Promise.all([
            db.TailorAssignment.count({ where: { tailorId: tailorIdNum } }),
            db.TailorAssignment.count({ where: { tailorId: tailorIdNum, isCompleted: true } }),
            db.TailorAssignment.sum('laborCost', { where: { tailorId: tailorIdNum, isCompleted: true } })
        ]);

        const assignments = await db.TailorAssignment.findAll({
            where: { tailorId: tailorIdNum },
            include: [{
                model: db.OrderItem,
                as: 'orderItem',
                attributes: ['id', 'garmentType', 'status', 'laborCost', 'totalCost', 'sellingPrice'],
                include: [{
                    model: db.Order,
                    as: 'order',
                    attributes: ['id', 'orderNumber', 'status', 'dueDate'],
                    include: [{
                        model: db.Customer,
                        as: 'customer',
                        attributes: ['id', 'name', 'phone']
                    }]
                }]
            }],
            order: [['assignedAt', 'DESC']]
        });

        // Get pending payments (settlements)
        const pendingPayments = await db.TailorPayment.findAll({
            where: {
                tailorId: tailorIdNum,
                type: { [Op.in]: ['settlement', 'payment'] },
                status: 'pending'
            },
            order: [['createdAt', 'DESC']]
        }).catch(e => {
            console.warn('TailorPayment.findAll() error:', e.message);
            return [];
        });

        // Calculate total pending amount
        const totalPendingAmount = pendingPayments.reduce((sum, p) => sum + Number(p.amount), 0);

        // FIXED: Cash Balance = Labor Cost - Settlement (not including advance)
        // Advance is kept separate for future work
        const cashBalance = (completedLaborCost || 0) - (totalSettlement || 0) - totalPendingAmount;

        return success(res, {
            tailor,
            stats: {
                totalAssigned,
                totalCompleted,
                completedLaborCost: completedLaborCost || 0,
                totalAdvance: totalAdvance || 0,
                totalSettlement: totalSettlement || 0,
                pendingAmount: totalPendingAmount,
                cashBalance: cashBalance,
                netBalance: cashBalance // For backward compatibility
            },
            assignments,
            pendingPayments
        });
    } catch (err) {
        console.error('Error in getTailorHistory:', err.message);
        next(err);
    }
};

exports.getWeeklySettlement = async (req, res, next) => {
    try {
        const { tailorId } = req.params;
        const { weeks } = req.query;
        const weeksBack = parseInt(weeks) || 8;

        const tailorIdNum = parseInt(tailorId);
        if (isNaN(tailorIdNum)) {
            return res.status(400).json({ success: false, message: 'Invalid tailor ID' });
        }

        const tailor = await db.User.findOne({
            where: { id: tailorIdNum, role: 'tailor' },
            attributes: ['id', 'name', 'phone']
        });

        if (!tailor) return notFound(res, 'Tailor not found');

        const totalWeeks = weeksBack;
        const startDate = subWeeks(new Date(), totalWeeks);

        const assignments = await db.TailorAssignment.findAll({
            where: {
                tailorId: tailorIdNum,
                isCompleted: true,
                completedAt: { [Op.gte]: startDate }
            },
            attributes: ['id', 'laborCost', 'completedAt'],
            raw: true
        });

        const payments = await db.TailorPayment.findAll({
            where: {
                tailorId: tailorIdNum,
                paymentDate: { [Op.gte]: startDate }
            },
            attributes: ['id', 'amount', 'type', 'paymentDate', 'description', 'status'],
            raw: true
        });

        const totalLaborCost = assignments.reduce((sum, a) => sum + (Number(a.laborCost) || 0), 0);
        
        const totalAdvance = payments
            .filter(p => p.type === 'advance')
            .reduce((sum, p) => sum + Number(p.amount), 0);
            
        const totalSettlement = payments
            .filter(p => p.type === 'settlement' || p.type === 'payment')
            .reduce((sum, p) => sum + Number(p.amount), 0);

        // Cash Balance = Labor - Settlement
        // Note: Advance is kept separate, but we also need to consider if balance is fully settled
        const cashBalance = totalLaborCost - totalSettlement;

        return success(res, {
            tailor,
            totals: {
                totalLaborCost,
                totalAdvance,
                totalSettlement,
                cashBalance,
                netBalance: cashBalance // For backward compatibility
            },
            recentPayments: payments.slice(0, 10)
        });
    } catch (err) {
        console.error('Error in getWeeklySettlement:', err.message);
        next(err);
    }
};

exports.settleWeekly = async (req, res, next) => {
    try {
        const { tailorId, weekStart, amount, description, adjustAdvance, useAdvanceAmount } = req.body;

        const tailor = await db.User.findOne({
            where: { id: tailorId, role: 'tailor' }
        });

        if (!tailor) return notFound(res, 'Tailor not found');

        // If adjustAdvance is true AND useAdvanceAmount > 0, record both settlement AND advance deduction
        if (adjustAdvance && useAdvanceAmount > 0) {
            // 1. Create settlement (cash payment)
            const settlement = await db.TailorPayment.create({
                tailorId,
                amount: Math.abs(amount),
                type: 'settlement',
                paymentDate: new Date(),
                status: 'completed',
                description: description || `Settlement using advance`
            });

            // 2. Create negative advance (deduction from advance)
            const adjustment = await db.TailorPayment.create({
                tailorId,
                amount: -Math.abs(useAdvanceAmount),
                type: 'advance',
                paymentDate: new Date(),
                description: `Advance used for settlement: ${description}`
            });

            return created(res, { settlement, adjustment }, 'Payment recorded with advance adjustment!');
        } else if (adjustAdvance) {
            // Only create negative advance (deduction)
            const adjustment = await db.TailorPayment.create({
                tailorId,
                amount: -Math.abs(amount),
                type: 'advance',
                paymentDate: new Date(),
                description: description || 'Advance adjustment from settlement'
            });
            return created(res, adjustment, 'Advance adjusted successfully');
        } else {
            // Record settlement payment only
            const settlement = await db.TailorPayment.create({
                tailorId,
                amount: Math.abs(amount),
                type: 'settlement',
                paymentDate: new Date(),
                status: 'completed',
                description: description || `Settlement for week starting ${weekStart}`
            });
            return created(res, settlement, 'Settlement recorded successfully');
        }
    } catch (err) { next(err); }
};

exports.getAllTailorHistory = async (req, res, next) => {
    try {
        const tailors = await db.User.findAll({
            where: { role: 'tailor', isActive: true },
            attributes: ['id', 'name', 'phone', 'email']
        });

        const tailorStats = await Promise.all(
            tailors.map(async (tailor) => {
                try {
                    const allPayments = await db.TailorPayment.findAll({
                        where: { tailorId: tailor.id },
                        attributes: ['type', 'amount'],
                        raw: true
                    });

                    const totalAdvance = allPayments
                        .filter(p => p.type === 'advance')
                        .reduce((sum, p) => sum + Number(p.amount), 0);

                    const totalSettlement = allPayments
                        .filter(p => p.type === 'settlement' || p.type === 'payment')
                        .reduce((sum, p) => sum + Number(p.amount), 0);

                    const [totalAssigned, totalCompleted, completedLaborCost] = await Promise.all([
                        db.TailorAssignment.count({ where: { tailorId: tailor.id } }),
                        db.TailorAssignment.count({ where: { tailorId: tailor.id, isCompleted: true } }),
                        db.TailorAssignment.sum('laborCost', { where: { tailorId: tailor.id, isCompleted: true } })
                    ]);

                    const cashBalance = (completedLaborCost || 0) - (totalSettlement || 0);

                    return {
                        tailor: { id: tailor.id, name: tailor.name, phone: tailor.phone },
                        stats: {
                            totalAssigned,
                            totalCompleted,
                            completedLaborCost: completedLaborCost || 0,
                            totalAdvance: totalAdvance || 0,
                            totalSettlement: totalSettlement || 0,
                            cashBalance: cashBalance,
                            netBalance: cashBalance
                        }
                    };
                } catch (err) {
                    console.error('Error processing tailor:', tailor.id, err.message);
                    return {
                        tailor: { id: tailor.id, name: tailor.name, phone: tailor.phone },
                        stats: { totalAssigned: 0, totalCompleted: 0, completedLaborCost: 0, totalAdvance: 0, totalSettlement: 0, cashBalance: 0, netBalance: 0 }
                    };
                }
            })
        );

        return success(res, tailorStats);
    } catch (err) {
        console.error('Error in getAllTailorHistory:', err);
        next(err);
    }
};

exports.giveAdvance = async (req, res, next) => {
    try {
        const { tailorId, amount, date, description } = req.body;

        const tailor = await db.User.findOne({
            where: { id: tailorId, role: 'tailor' }
        });

        if (!tailor) return notFound(res, 'Tailor not found');

        const paymentDate = date ? new Date(date) : new Date();

        const payment = await db.TailorPayment.create({
            tailorId,
            amount,
            type: 'advance',
            paymentDate,
            description
        });

        return created(res, payment, 'Advance payment recorded successfully');
    } catch (err) { next(err); }
};

exports.getAdvanceHistory = async (req, res, next) => {
    try {
        const { tailorId } = req.params;

        const payments = await db.TailorPayment.findAll({
            where: { tailorId, type: 'advance' },
            order: [['paymentDate', 'DESC']],
            attributes: ['id', 'amount', 'paymentDate', 'description']
        });

        const totalAdvance = payments.reduce((sum, p) => sum + Number(p.amount), 0);

        return success(res, { payments, totalAdvance });
    } catch (err) { next(err); }
};

exports.recordPayment = async (req, res, next) => {
    try {
        const { tailorId, amount, type, description } = req.body;

        const tailor = await db.User.findOne({
            where: { id: tailorId, role: 'tailor' }
        });

        if (!tailor) return notFound(res, 'Tailor not found');

        const payment = await db.TailorPayment.create({
            tailorId,
            amount,
            type: type || 'payment',
            paymentDate: new Date(),
            description
        });

        return created(res, payment, 'Payment recorded successfully');
    } catch (err) { next(err); }
};
