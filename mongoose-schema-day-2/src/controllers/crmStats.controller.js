const Customer = require("../models/Customer");
const Company = require("../models/Company");
const Deal = require("../models/Deal");
const Activity = require("../models/Activity");

// @desc    Get aggregated CRM dashboard statistics
// @route   GET /api/crm/stats
const getCrmStats = async (_req, res, next) => {
    try {
        const [
            totalCustomers,
            totalCompanies,
            activeDeals,
            dealValueAgg,
            statusBreakdown,
            recentActivities,
            recentDeals,
        ] = await Promise.all([
            Customer.countDocuments(),
            Company.countDocuments(),
            Deal.countDocuments({ status: { $nin: ["won", "lost"] } }),
            Deal.aggregate([
                {
                    $group: {
                        _id: null,
                        totalValue: { $sum: "$value" },
                        wonValue: {
                            $sum: { $cond: [{ $eq: ["$status", "won"] }, "$value", 0] },
                        },
                        activeValue: {
                            $sum: {
                                $cond: [
                                    { $not: [{ $in: ["$status", ["won", "lost"]] }] },
                                    "$value",
                                    0,
                                ],
                            },
                        },
                    },
                },
            ]),
            Deal.aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                        value: { $sum: "$value" },
                    },
                },
            ]),
            Activity.find()
                .populate("customer", "fullName email customerId")
                .sort({ activityDate: -1, createdAt: -1 })
                .limit(6),
            Deal.find()
                .populate("customer", "fullName email customerId")
                .sort({ createdAt: -1 })
                .limit(5),
        ]);

        const totals = dealValueAgg[0] || {
            totalValue: 0,
            wonValue: 0,
            activeValue: 0,
        };

        const dealsByStatus = statusBreakdown.reduce((acc, row) => {
            acc[row._id] = { count: row.count, value: row.value };
            return acc;
        }, {});

        return res.status(200).json({
            success: true,
            data: {
                totalCustomers,
                totalCompanies,
                activeDeals,
                totalDealValue: totals.totalValue,
                wonDealValue: totals.wonValue,
                activeDealValue: totals.activeValue,
                dealsByStatus,
                recentActivities,
                recentDeals,
            },
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getCrmStats };
