const STRICT_NUMBER_REGEX = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

export function parseNumericValue(raw) {
  if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") {
    return null;
  }
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }

  let str = String(raw).trim();
  if (!str) return null;

  // Strip common formatting: leading currency symbols and thousands separators
  str = str.replace(/^[$₹€£]\s*/, "").replace(/,/g, "");
  if (!STRICT_NUMBER_REGEX.test(str)) {
    return null;
  }

  const parsed = Number(str);
  return Number.isFinite(parsed) ? parsed : null;
}

export function extractColumns(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const colSet = new Set();
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    for (const key of Object.keys(row)) {
      if (key !== "") colSet.add(key);
    }
  }
  return Array.from(colSet);
}

export function analyzeColumns(rows) {
  const columns = extractColumns(rows);
  const columnMeta = {};

  for (const col of columns) {
    let nonEmptyCount = 0;
    let numericCount = 0;
    const uniqueValues = new Set();

    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const val = row[col];
      if (val === undefined || val === null || String(val).trim() === "") continue;

      nonEmptyCount += 1;
      uniqueValues.add(String(val).trim());
      if (parseNumericValue(val) !== null) {
        numericCount += 1;
      }
    }

    const isNumeric = nonEmptyCount > 0 && numericCount / nonEmptyCount >= 0.6;
    columnMeta[col] = {
      name: col,
      nonEmptyCount,
      numericCount,
      uniqueCount: uniqueValues.size,
      isNumeric,
    };
  }

  const numericColumns = columns.filter((col) => columnMeta[col]?.isNumeric);
  const secondCol = columns[1] || null;
  const secondColIsNumeric = Boolean(secondCol && columnMeta[secondCol]?.isNumeric);

  return {
    columns,
    columnMeta,
    numericColumns,
    secondCol,
    secondColIsNumeric,
  };
}

export function buildGroupedSeries(rows, options = {}) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const analysis = analyzeColumns(safeRows);
  const { columns, columnMeta, numericColumns, secondCol, secondColIsNumeric } = analysis;

  if (columns.length === 0 || safeRows.length === 0) {
    return {
      groups: [],
      resolvedMode: "count",
      groupBy: "",
      valueColumn: "",
      totalGroups: 0,
      totalRows: 0,
      reason: "No rows available.",
      analysis,
    };
  }

  const groupBy = options.groupBy && columns.includes(options.groupBy)
    ? options.groupBy
    : columns[0];

  const requestedValueCol =
    options.valueColumn && columns.includes(options.valueColumn)
      ? options.valueColumn
      : secondColIsNumeric
        ? secondCol
        : numericColumns[0] || secondCol || columns[0];

  const requestedMode = options.mode || "auto";

  let resolvedMode = requestedMode;
  let reason = "";

  if (requestedMode === "auto") {
    // Core rule: if the 2nd column doesn't contain numbers, group by Field 1 and count occurrences
    const explicitCol = options.valueColumn && columns.includes(options.valueColumn) ? options.valueColumn : null;
    if (explicitCol) {
      if (columnMeta[explicitCol]?.isNumeric) {
        resolvedMode = "sum";
        reason = `Sum of "${explicitCol}" grouped by "${groupBy}"`;
      } else {
        resolvedMode = "count";
        reason = `Counting occurrences of "${groupBy}" ("${explicitCol}" is non-numeric)`;
      }
    } else if (secondCol && secondColIsNumeric) {
      resolvedMode = "sum";
      reason = `Sum of "${secondCol}" grouped by "${groupBy}"`;
    } else {
      resolvedMode = "count";
      reason = secondCol
        ? `Counting occurrences of "${groupBy}" ("${secondCol}" is non-numeric)`
        : `Counting occurrences of "${groupBy}"`;
    }
  } else if (resolvedMode === "count") {
    reason = `Counting occurrences of "${groupBy}"`;
  } else {
    if (!columnMeta[requestedValueCol]?.isNumeric) {
      resolvedMode = "count";
      reason = `Counting occurrences of "${groupBy}" ("${requestedValueCol}" has no numeric values)`;
    } else {
      const modeLabel =
        resolvedMode === "sum"
          ? "Sum"
          : resolvedMode === "average"
            ? "Average"
            : resolvedMode === "min"
              ? "Minimum"
              : "Maximum";
      reason = `${modeLabel} of "${requestedValueCol}" grouped by "${groupBy}"`;
    }
  }

  const groupMap = new Map();

  for (const row of safeRows) {
    if (!row || typeof row !== "object") continue;
    const rawLabel = row[groupBy];
    const label =
      rawLabel !== undefined && rawLabel !== null && String(rawLabel).trim() !== ""
        ? String(rawLabel).trim()
        : "(Blank)";

    if (!groupMap.has(label)) {
      groupMap.set(label, {
        label,
        count: 0,
        sum: 0,
        numericCount: 0,
        min: Infinity,
        max: -Infinity,
      });
    }

    const entry = groupMap.get(label);
    entry.count += 1;

    if (resolvedMode !== "count" && requestedValueCol) {
      const num = parseNumericValue(row[requestedValueCol]);
      if (num !== null) {
        entry.sum += num;
        entry.numericCount += 1;
        if (num < entry.min) entry.min = num;
        if (num > entry.max) entry.max = num;
      }
    }
  }

  let groups = Array.from(groupMap.values()).map((entry) => {
    let value = entry.count;
    if (resolvedMode === "sum") {
      value = entry.sum;
    } else if (resolvedMode === "average") {
      value = entry.numericCount > 0 ? entry.sum / entry.numericCount : 0;
    } else if (resolvedMode === "min") {
      value = entry.numericCount > 0 ? entry.min : 0;
    } else if (resolvedMode === "max") {
      value = entry.numericCount > 0 ? entry.max : 0;
    }

    return {
      label: entry.label,
      value: Number(value.toFixed(2)),
      count: entry.count,
    };
  });

  const sortBy = options.sortBy || "value_desc";
  if (sortBy === "value_desc") {
    groups.sort((a, b) => b.value - a.value || b.count - a.count || a.label.localeCompare(b.label));
  } else if (sortBy === "value_asc") {
    groups.sort((a, b) => a.value - b.value || a.count - b.count || a.label.localeCompare(b.label));
  } else if (sortBy === "label_asc") {
    groups.sort((a, b) => a.label.localeCompare(b.label));
  }

  const totalGroups = groups.length;
  const limit = options.limit;
  if (typeof limit === "number" && limit > 0 && groups.length > limit) {
    groups = groups.slice(0, limit);
  }

  return {
    groups,
    resolvedMode,
    groupBy,
    valueColumn: resolvedMode === "count" ? "Count" : requestedValueCol,
    totalGroups,
    totalRows: safeRows.length,
    reason,
    analysis,
  };
}

export function computeDatasetSummary(rows) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const analysis = analyzeColumns(safeRows);
  const { columns, columnMeta, numericColumns, secondCol, secondColIsNumeric } = analysis;

  if (safeRows.length === 0 || columns.length === 0) {
    return {
      rowCount: 0,
      columnCount: 0,
      primaryField: "",
      uniquePrimaryCount: 0,
      topGroup: null,
      numericSummary: null,
      analysis,
    };
  }

  const primaryField = columns[0];
  const counts = new Map();
  for (const row of safeRows) {
    const raw = row?.[primaryField];
    const label = raw !== undefined && raw !== null && String(raw).trim() !== ""
      ? String(raw).trim()
      : "(Blank)";
    counts.set(label, (counts.get(label) || 0) + 1);
  }

  let topGroup = null;
  for (const [label, count] of counts.entries()) {
    if (!topGroup || count > topGroup.count) {
      topGroup = { label, count };
    }
  }

  const targetNumericCol = secondColIsNumeric ? secondCol : numericColumns[0] || null;
  let numericSummary = null;

  if (targetNumericCol) {
    const nums = safeRows
      .map((row) => parseNumericValue(row?.[targetNumericCol]))
      .filter((v) => v !== null);

    if (nums.length > 0) {
      const total = nums.reduce((acc, v) => acc + v, 0);
      numericSummary = {
        key: targetNumericCol,
        total,
        average: total / nums.length,
        min: Math.min(...nums),
        max: Math.max(...nums),
        count: nums.length,
      };
    }
  }

  return {
    rowCount: safeRows.length,
    columnCount: columns.length,
    primaryField,
    uniquePrimaryCount: columnMeta[primaryField]?.uniqueCount || 0,
    topGroup,
    numericSummary,
    analysis,
  };
}
