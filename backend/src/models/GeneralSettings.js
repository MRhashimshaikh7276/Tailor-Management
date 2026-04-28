const { DataTypes } = require('sequelize');


module.exports.GeneralSettings = (sequelize) => {
    const GeneralSettings = sequelize.define(
        'GeneralSettings',
        {
            id: {
                type: DataTypes.INTEGER.UNSIGNED,
                primaryKey: true,
                autoIncrement: true,
            },
            company_name: {

                type: DataTypes.STRING(100),
                allowNull: true,
            },
            company_logo: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            company_address: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            company_number: {
                type: DataTypes.STRING(20),
                allowNull: true,
            },
            notes: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            whatsapp_message: {
                type: DataTypes.BOOLEAN,
                defaultValue: false,
            },
            whatsapp_url: {
                type: DataTypes.STRING(500),
                allowNull: true,
            },
            whatsapp_api_key: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
        },
        {
            tableName: 'general_settings',

            underscored: true,
            paranoid: true,
        }
    );
    return GeneralSettings;

};