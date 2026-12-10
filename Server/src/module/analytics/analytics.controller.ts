import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { getAnalyticsOverview } from "./analytics.service.js";
import type { AnalyticsQuery } from "./analytics.validation.js";

export const overview = catchAsync(async (req, res) => {
  const { days, top } = req.query as unknown as AnalyticsQuery;

  const data = await getAnalyticsOverview(days, top);

  sendResponse(res, {
    message: "Analytics overview fetched successfully",
    data,
  });
});
