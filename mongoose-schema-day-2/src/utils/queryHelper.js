const mongoose = require("mongoose");

const escapeRegex = (value) =>
    String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidObjectId = (id) =>
    typeof id === "string" && mongoose.Types.ObjectId.isValid(id);

const parsePagination = (query = {}, defaultLimit = 10, maxLimit = 100) => {
    const rawPage = Number.parseInt(query.page, 10);
    const rawLimit = Number.parseInt(query.limit, 10);

    const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;
    const limit =
        Number.isNaN(rawLimit) || rawLimit < 1
            ? defaultLimit
            : Math.min(rawLimit, maxLimit);
    const skip = (page - 1) * limit;

    return { page, limit, skip };
};

const parseSort = (query = {}, allowedFields = ["createdAt"], defaultField = "createdAt") => {
    const requested = typeof query.sortBy === "string" ? query.sortBy.trim() : "";
    const sortBy = allowedFields.includes(requested) ? requested : defaultField;
    const order = String(query.order || "desc").toLowerCase() === "asc" ? 1 : -1;

    return { [sortBy]: order };
};

const buildPaginationMeta = (page, limit, totalRecords) => {
    const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
    return {
        currentPage: page,
        totalPages,
        totalRecords,
        pageSize: limit,
    };
};

module.exports = {
    escapeRegex,
    isValidObjectId,
    parsePagination,
    parseSort,
    buildPaginationMeta,
};
