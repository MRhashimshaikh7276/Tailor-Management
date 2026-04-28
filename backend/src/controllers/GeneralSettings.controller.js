const db = require('../models');
const { success, created, notFound } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { uploadCompanyLogo } = require('../middleware/multer');

// Wrapper for multer to handle promises
const uploadMiddleware = (req, res, next) => {
    return new Promise((resolve, reject) => {
        uploadCompanyLogo(req, res, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
};

exports.getSettings = async (req, res, next) => {
    try {
        const settings = await db.GeneralSettings.findOne();
        if (!settings) return notFound(res);
        return success(res, settings);
    } catch (err) { next(err); }
};

exports.updateSettings = async (req, res, next) => {
    try {
        // Handle file upload first
        await uploadMiddleware(req, res);

        let settings = await db.GeneralSettings.findOne();

        // Prepare update data
        const updateData = { ...req.body };

        // Convert string booleans to actual booleans for FormData submissions
        if (updateData.whatsapp_message !== undefined) {
            updateData.whatsapp_message = updateData.whatsapp_message === 'true' || updateData.whatsapp_message === true;
        }

        // If file was uploaded, add the file path
        if (req.file) {
            updateData.company_logo = `/uploads/${req.file.filename}`;
        }

        if (!settings) {
            settings = await db.GeneralSettings.create(updateData);
            return created(res, settings, 'Settings created');
        }
        await settings.update(updateData);
        return success(res, settings, 'Settings updated');
    } catch (err) { next(err); }
};

