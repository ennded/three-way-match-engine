const { asyncHandler } = require('../utils/asyncHandler');
const { ApiError } = require('../utils/ApiError');
const SkuMaster = require('../models/SkuMaster');

function handleDuplicateKeyError(err) {
  if (err && err.code === 11000) {
    throw new ApiError(409, 'A SKU Master record with this skuErpCode already exists');
  }
  throw err;
}

const list = asyncHandler(async (req, res) => {
  const records = await SkuMaster.find({}).sort({ skuErpCode: 1 });
  res.json(records);
});

const getById = asyncHandler(async (req, res) => {
  const record = await SkuMaster.findById(req.params.id);
  if (!record) throw new ApiError(404, 'SKU Master record not found');
  res.json(record);
});

const create = asyncHandler(async (req, res) => {
  try {
    const record = await SkuMaster.create(req.body);
    res.status(201).json(record);
  } catch (err) {
    handleDuplicateKeyError(err);
  }
});

const update = asyncHandler(async (req, res) => {
  try {
    const record = await SkuMaster.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!record) throw new ApiError(404, 'SKU Master record not found');
    res.json(record);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    handleDuplicateKeyError(err);
  }
});

const remove = asyncHandler(async (req, res) => {
  const record = await SkuMaster.findByIdAndDelete(req.params.id);
  if (!record) throw new ApiError(404, 'SKU Master record not found');
  res.status(204).send();
});

module.exports = { list, getById, create, update, remove };
