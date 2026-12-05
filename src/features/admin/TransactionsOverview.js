
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import EvStationIcon from "@mui/icons-material/EvStation";
import ReplayIcon from "@mui/icons-material/Replay";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SendIcon from "@mui/icons-material/Send";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRightIcon from "@mui/icons-material/KeyboardArrowRight";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import AccountBalanceIconOutlined from "@mui/icons-material/AccountBalanceOutlined";

import { apiFetch } from "../../utils/apiFetch";

// -----------------------------------------------------------------------------
// CONFIG
// -----------------------------------------------------------------------------

const PAGE_LIMIT = 100;

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_year", label: "This Year" },
  { value: "last_year", label: "Last Year" },
];

const CATEGORIES = [
  { value: "all", label: "All Transactions" },
  { value: "wallet_topup", label: "Wallet Top-ups" },
  { value: "charging", label: "Charging" },
  { value: "wallet_refund", label: "Wallet Refunds" },
  { value: "bank_refund", label: "Bank Refunds" },
  { value: "admin", label: "Admin Adjustments" },
];

const FONT = '"Inter", "Roboto", "Arial", sans-serif';

const STATUS = {
  SUCCESS: { label: "Success", color: "#15803d", bg: "#dcfce7", icon: CheckCircleIcon },
  FAILED: { label: "Failed", color: "#b91c1c", bg: "#fee2e2", icon: ErrorIcon },
  PENDING: { label: "Pending", color: "#a16207", bg: "#fef3c7", icon: HourglassTopIcon },
  INITIATED: { label: "Initiated", color: "#c2410c", bg: "#ffedd5", icon: HourglassTopIcon },
  ONHOLD: { label: "On Hold", color: "#1d4ed8", bg: "#dbeafe", icon: WarningAmberIcon },
  CANCELLED: { label: "Cancelled", color: "#52525b", bg: "#f4f4f5", icon: CloseIcon },
};

const CATEGORY = {
  wallet_topup: {
    label: "Wallet Top-up",
    color: "#1d4ed8",
    bg: "#eff6ff",
    icon: AccountBalanceWalletIcon,
  },
  charging: {
    label: "Charging",
    color: "#15803d",
    bg: "#f0fdf4",
    icon: EvStationIcon,
  },
  wallet_refund: {
    label: "Wallet Refund",
    color: "#7e22ce",
    bg: "#faf5ff",
    icon: ReplayIcon,
  },
  bank_refund: {
    label: "Bank Refund",
    color: "#9333ea",
    bg: "#fdf4ff",
    icon: AccountBalanceIcon,
  },
  admin: {
    label: "Admin Adjustment",
    color: "#c2410c",
    bg: "#fff7ed",
    icon: AdminPanelSettingsIcon,
  },
};

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";

  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const dateShort = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const initials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

const avatarColor = (name = "") => {
  const colors = [
    "#2563eb", "#7c3aed", "#db2777", "#059669",
    "#d97706", "#dc2626", "#0891b2",
  ];
  return colors[(String(name).charCodeAt(0) || 0) % colors.length];
};

const categoryConfig = (txn) =>
  CATEGORY[txn?.category] || {
    label: txn?.subType || "Transaction",
    color: "#475569",
    bg: "#f1f5f9",
    icon: ReceiptLongIcon,
  };

const statusConfig = (status) =>
  STATUS[status] || {
    label: status || "Unknown",
    color: "#475569",
    bg: "#f1f5f9",
    icon: ReceiptLongIcon,
  };

const directionOf = (txn) => {
  if (txn?.direction === "credit") return "credit";
  if (txn?.direction === "debit") return "debit";

  if (
    ["wallet_topup", "wallet_refund", "bank_refund"].includes(txn?.category)
  ) {
    return "credit";
  }

  if (txn?.category === "admin" && txn?.subType === "Admin Credit") {
    return "credit";
  }

  return "debit";
};

const amountOf = (txn) => Number(txn?.amount || 0);

const getOrderKey = (txn) => {
  const orderId = String(txn?.orderId || "").trim();

  // Keep unrelated records separate when no Order ID exists.
  return orderId || `individual:${txn?.source || "transaction"}:${txn?._id}`;
};

// -----------------------------------------------------------------------------
// GROUP RECORDS BY ORDER ID
// -----------------------------------------------------------------------------

function groupTransactions(records) {
  const groups = new Map();

  records.forEach((txn) => {
    const key = getOrderKey(txn);

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        orderId: txn.orderId || null,
        userName: txn.userName || "Unknown User",
        userMobile: txn.userMobile || "—",
        records: [],
        creditTotal: 0,
        debitTotal: 0,
        netAmount: 0,
        latestDate: txn.createdAt,
      });
    }

    const group = groups.get(key);
    group.records.push(txn);

    if (directionOf(txn) === "credit") {
      group.creditTotal += amountOf(txn);
      group.netAmount += amountOf(txn);
    } else {
      group.debitTotal += amountOf(txn);
      group.netAmount -= amountOf(txn);
    }

    if (
      new Date(txn.createdAt || 0).getTime() >
      new Date(group.latestDate || 0).getTime()
    ) {
      group.latestDate = txn.createdAt;
    }
  });

  return Array.from(groups.values())
    .map((group) => {
      group.records.sort(
        (a, b) =>
          new Date(a.createdAt || 0).getTime() -
          new Date(b.createdAt || 0).getTime()
      );

      group.latestRecord = group.records[group.records.length - 1];

      group.statuses = [
        ...new Set(group.records.map((record) => record.status).filter(Boolean)),
      ];

      group.categories = [
        ...new Set(group.records.map((record) => record.category).filter(Boolean)),
      ];

      return group;
    })
    .sort(
      (a, b) =>
        new Date(b.latestDate || 0).getTime() -
        new Date(a.latestDate || 0).getTime()
    );
}

// -----------------------------------------------------------------------------
// COMMON COMPONENTS
// -----------------------------------------------------------------------------

function StatusBadge({ status, large = false }) {
  const config = statusConfig(status);
  const Icon = config.icon;

  return (
    <Chip
      icon={<Icon />}
      label={config.label}
      size="small"
      sx={{
        height: large ? 30 : 25,
        borderRadius: 1.5,
        backgroundColor: config.bg,
        color: config.color,
        fontSize: large ? 12 : 11,
        fontWeight: 800,
        "& .MuiChip-icon": {
          color: config.color,
          fontSize: large ? 17 : 15,
          ml: 0.8,
        },
      }}
    />
  );
}

function CategoryBadge({ txn }) {
  const config = categoryConfig(txn);
  const Icon = config.icon;

  return (
    <Chip
      icon={<Icon />}
      label={config.label}
      size="small"
      sx={{
        height: 27,
        backgroundColor: config.bg,
        color: config.color,
        fontWeight: 800,
        fontSize: 11,
        "& .MuiChip-icon": { color: config.color, fontSize: 16 },
      }}
    />
  );
}

function StatusCount({ label, value, color, bg }) {
  return (
    <Box
      sx={{
        flex: "1 1 85px",
        minWidth: 78,
        p: 1.1,
        borderRadius: 2,
        backgroundColor: bg,
        border: `1px solid ${color}22`,
      }}
    >
      <Typography
        sx={{
          fontSize: 10,
          fontWeight: 800,
          color,
          textTransform: "uppercase",
          letterSpacing: 0.3,
        }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: 21,
          lineHeight: 1.25,
          fontWeight: 900,
          color,
          mt: 0.25,
        }}
      >
        {Number(value || 0).toLocaleString("en-IN")}
      </Typography>
    </Box>
  );
}

function SummaryCard({ title, metric, icon: Icon, color, bg }) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid #e2e8f0",
        borderRadius: 3,
        background: "#fff",
      }}
    >
      <CardContent sx={{ p: { xs: 1.8, sm: 2.2 }, "&:last-child": { pb: 2.2 } }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
        >
          <Typography
            sx={{
              fontSize: { xs: 12, sm: 13 },
              fontWeight: 800,
              color: "#475569",
            }}
          >
            {title}
          </Typography>

          <Box
            sx={{
              width: 38,
              height: 38,
              flexShrink: 0,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              backgroundColor: bg,
              color,
            }}
          >
            <Icon sx={{ fontSize: 21 }} />
          </Box>
        </Stack>

        <Typography
          sx={{
            fontSize: { xs: 22, sm: 26, lg: 28 },
            fontWeight: 900,
            lineHeight: 1.25,
            letterSpacing: -0.5,
            color: "#0f172a",
            mt: 1.1,
          }}
        >
          {money(metric?.successfulAmount)}
        </Typography>

        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 700,
            color: "#64748b",
            mt: 0.4,
          }}
        >
          {Number(metric?.successfulCount || 0).toLocaleString("en-IN")} successful
        </Typography>

        <Divider sx={{ my: 1.5 }} />

        <Grid container spacing={1}>
          <Grid item xs={6}>
            <StatusCount
              label="Success"
              value={metric?.successfulCount}
              color="#15803d"
              bg="#f0fdf4"
            />
          </Grid>
          <Grid item xs={6}>
            <StatusCount
              label="Pending"
              value={metric?.pendingCount}
              color="#a16207"
              bg="#fffbeb"
            />
          </Grid>
          <Grid item xs={6}>
            <StatusCount
              label="Initiated"
              value={metric?.initiatedCount}
              color="#c2410c"
              bg="#fff7ed"
            />
          </Grid>
          <Grid item xs={6}>
            <StatusCount
              label="Failed"
              value={metric?.failedCount}
              color="#b91c1c"
              bg="#fef2f2"
            />
          </Grid>
          {(metric?.onHoldCount || 0) > 0 && (
            <Grid item xs={6}>
              <StatusCount
                label="On Hold"
                value={metric.onHoldCount}
                color="#1d4ed8"
                bg="#eff6ff"
              />
            </Grid>
          )}
          {(metric?.cancelledCount || 0) > 0 && (
            <Grid item xs={6}>
              <StatusCount
                label="Cancelled"
                value={metric.cancelledCount}
                color="#52525b"
                bg="#f4f4f5"
              />
            </Grid>
          )}
        </Grid>
      </CardContent>
    </Card>
  );
}

function DetailLine({ label, value, mono = false }) {
  if (value === undefined || value === null || value === "") return null;

  return (
    <Stack
      direction="row"
      alignItems="flex-start"
      justifyContent="space-between"
      spacing={2}
      sx={{ py: 0.9 }}
    >
      <Typography sx={{ fontSize: 12, color: "#64748b", flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: 12,
          fontWeight: 700,
          color: "#1e293b",
          textAlign: "right",
          overflowWrap: "anywhere",
          fontFamily: mono ? "monospace" : FONT,
        }}
      >
        {value}
      </Typography>
    </Stack>
  );
}

// -----------------------------------------------------------------------------
// ORDER DETAIL DRAWER - COMPLETE TRANSACTION FLOW
// -----------------------------------------------------------------------------

function OrderDrawer({ group, onClose, onProcessRefund }) {
  const [refundBusyId, setRefundBusyId] = useState(null);

  if (!group) return null;

  const records = group.records || [];

  const processRefund = async (txn) => {
    setRefundBusyId(txn._id);
    try {
      await onProcessRefund(txn);
    } finally {
      setRefundBusyId(null);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={Boolean(group)}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: "100%", sm: 520, lg: 570 },
          maxWidth: "100vw",
          borderRadius: { xs: 0, sm: "18px 0 0 18px" },
        },
      }}
    >
      <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: 2.5,
            color: "#fff",
            background: "linear-gradient(135deg,#172554,#0f172a)",
          }}
        >
          <Stack direction="row" justifyContent="space-between" spacing={2}>
            <Box minWidth={0}>
              <Typography sx={{ fontSize: 19, fontWeight: 900 }}>
                Order Details
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#cbd5e1", mt: 0.5 }}>
                {group.orderId || "No Order ID"}
              </Typography>
            </Box>
            <IconButton onClick={onClose} sx={{ color: "#fff" }}>
              <CloseIcon />
            </IconButton>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center" mt={2.5}>
            <Avatar
              sx={{
                width: 44,
                height: 44,
                fontWeight: 900,
                backgroundColor: avatarColor(group.userName),
              }}
            >
              {initials(group.userName)}
            </Avatar>
            <Box minWidth={0}>
              <Typography sx={{ fontSize: 15, fontWeight: 800 }}>
                {group.userName}
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#cbd5e1" }}>
                {group.userMobile}
              </Typography>
            </Box>
          </Stack>

          <Grid container spacing={1} mt={1}>
            <Grid item xs={4}>
              <Box sx={{ p: 1.2, borderRadius: 2, background: "#ffffff12" }}>
                <Typography sx={{ fontSize: 10, color: "#cbd5e1" }}>
                  CREDITS
                </Typography>
                <Typography sx={{ fontSize: 16, fontWeight: 900, color: "#86efac" }}>
                  {money(group.creditTotal)}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box sx={{ p: 1.2, borderRadius: 2, background: "#ffffff12" }}>
                <Typography sx={{ fontSize: 10, color: "#cbd5e1" }}>
                  DEBITS
                </Typography>
                <Typography sx={{ fontSize: 16, fontWeight: 900, color: "#fca5a5" }}>
                  {money(group.debitTotal)}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={4}>
              <Box sx={{ p: 1.2, borderRadius: 2, background: "#ffffff12" }}>
                <Typography sx={{ fontSize: 10, color: "#cbd5e1" }}>
                  NET FLOW
                </Typography>
                <Typography
                  sx={{
                    fontSize: 16,
                    fontWeight: 900,
                    color: group.netAmount >= 0 ? "#86efac" : "#fca5a5",
                  }}
                >
                  {money(Math.abs(group.netAmount))}
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ flex: 1, overflowY: "auto", p: { xs: 2, sm: 3 } }}>
          <Typography sx={{ fontSize: 14, fontWeight: 900, mb: 1.5 }}>
            Transaction Flow ({records.length})
          </Typography>

          <Box sx={{ position: "relative", pl: 2.5 }}>
            <Box
              sx={{
                position: "absolute",
                left: 7,
                top: 12,
                bottom: 20,
                width: 2,
                backgroundColor: "#e2e8f0",
              }}
            />

            {records.map((txn, index) => {
              const direction = directionOf(txn);
              const config = categoryConfig(txn);
              const isBankRefund =
                txn.source === "refund" &&
                txn.destination === "bank" &&
                txn.status === "INITIATED";

              return (
                <Box key={`${txn.source}-${txn._id}-${index}`} sx={{ position: "relative", pb: 2.5 }}>
                  <Box
                    sx={{
                      position: "absolute",
                      left: -21,
                      top: 7,
                      width: 13,
                      height: 13,
                      borderRadius: "50%",
                      border: "3px solid #fff",
                      backgroundColor: direction === "credit" ? "#16a34a" : "#dc2626",
                      boxShadow: "0 0 0 2px #cbd5e1",
                      zIndex: 1,
                    }}
                  />

                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.8,
                      borderRadius: 2.5,
                      border: "1px solid #e2e8f0",
                      backgroundColor: "#fff",
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      spacing={1}
                    >
                      <Box minWidth={0}>
                        <Typography sx={{ fontSize: 13, fontWeight: 900, color: "#0f172a" }}>
                          {txn.subType || config.label}
                        </Typography>
                        <Typography sx={{ fontSize: 11, color: "#64748b", mt: 0.4 }}>
                          {dateTime(txn.createdAt)}
                        </Typography>
                      </Box>

                      <Typography
                        sx={{
                          fontSize: 15,
                          fontWeight: 900,
                          whiteSpace: "nowrap",
                          color: direction === "credit" ? "#15803d" : "#dc2626",
                        }}
                      >
                        {direction === "credit" ? "+" : "−"}
                        {money(txn.amount)}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={0.8}
                      alignItems="center"
                      flexWrap="wrap"
                      useFlexGap
                      mt={1.2}
                    >
                      <CategoryBadge txn={txn} />
                      <StatusBadge status={txn.status} />
                    </Stack>

                    <Divider sx={{ my: 1.3 }} />

                    <DetailLine label="Source" value={txn.source} />
                    <DetailLine label="Gateway" value={txn.gateway} />
                    <DetailLine label="Payment Method" value={txn.paymentMethod} />
                    <DetailLine label="Payment ID" value={txn.cfPaymentId} mono />
                    <DetailLine label="Bank Reference" value={txn.bankReference} mono />
                    <DetailLine label="Session ID" value={txn.sessionId} mono />
                    <DetailLine label="Device ID" value={txn.deviceId} mono />
                    <DetailLine label="Refund ID" value={txn.refundId} mono />
                    <DetailLine label="Cashfree Refund ID" value={txn.cfRefundId} mono />
                    <DetailLine label="ARN / UTR" value={txn.arnNumber} mono />
                    <DetailLine label="Description" value={txn.description || txn.refundNote} />
                    <DetailLine label="Initiated By" value={txn.initiatedBy} />
                    <DetailLine label="Balance Before" value={txn.balanceBefore != null ? money(txn.balanceBefore) : null} />
                    <DetailLine label="Balance After" value={txn.balanceAfter != null ? money(txn.balanceAfter) : null} />
                    <DetailLine label="Processed At" value={txn.processedAt ? dateTime(txn.processedAt) : null} />
                    <DetailLine label="Status Details" value={txn.statusDescription} />

                    {txn.failureReason && (
                      <Alert severity="error" sx={{ mt: 1, fontSize: 12 }}>
                        {txn.failureReason}
                      </Alert>
                    )}

                    {isBankRefund && (
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={
                          refundBusyId === txn._id
                            ? <CircularProgress size={15} color="inherit" />
                            : <SendIcon />
                        }
                        disabled={Boolean(refundBusyId)}
                        onClick={() => processRefund(txn)}
                        sx={{
                          mt: 1.5,
                          borderRadius: 2,
                          backgroundColor: "#ea580c",
                          fontWeight: 800,
                          textTransform: "none",
                          "&:hover": { backgroundColor: "#c2410c" },
                        }}
                      >
                        {refundBusyId === txn._id ? "Processing..." : "Process Bank Refund"}
                      </Button>
                    )}
                  </Paper>
                </Box>
              );
            })}
          </Box>
        </Box>

        <Box sx={{ p: 2, borderTop: "1px solid #e2e8f0" }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={onClose}
            sx={{ borderRadius: 2, fontWeight: 800, textTransform: "none" }}
          >
            Close
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

// -----------------------------------------------------------------------------
// MAIN PAGE
// -----------------------------------------------------------------------------

export default function TransactionsOverview() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [summaryPeriod, setSummaryPeriod] = useState("this_month");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tableError, setTableError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedGroup, setSelectedGroup] = useState(null);
  const [summaryExpanded, setSummaryExpanded] = useState(!isMobile);
  const [filtersExpanded, setFiltersExpanded] = useState(!isMobile);

  const [refundTarget, setRefundTarget] = useState(null);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundLoading, setRefundLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const summaryRequest = useRef(0);
  const historyRequest = useRef(0);

  useEffect(() => {
    setSummaryExpanded(!isMobile);
    setFiltersExpanded(!isMobile);
  }, [isMobile]);

  // ---------------------------------------------------------------------------
  // SUMMARY REQUEST
  // ---------------------------------------------------------------------------

  const loadSummary = useCallback(async () => {
    const requestId = ++summaryRequest.current;
    setSummaryLoading(true);
    setSummaryError("");

    try {
      const params = new URLSearchParams({ period: summaryPeriod });
      const response = await apiFetch(
        `/api/admin/transactions/summary?${params.toString()}`
      );

      if (requestId !== summaryRequest.current) return;

      if (!response?.success) {
        throw new Error(response?.message || "Unable to load summary");
      }

      setSummary(response.summary || {});
    } catch (error) {
      if (requestId !== summaryRequest.current) return;
      setSummaryError(error.message || "Unable to load summary");
    } finally {
      if (requestId === summaryRequest.current) setSummaryLoading(false);
    }
  }, [summaryPeriod]);

  useEffect(() => {
    loadSummary();
    return () => {
      summaryRequest.current += 1;
    };
  }, [loadSummary]);

  // ---------------------------------------------------------------------------
  // HISTORY REQUEST
  // ---------------------------------------------------------------------------

  const loadHistory = useCallback(async () => {
    const requestId = ++historyRequest.current;
    setLoading(true);
    setTableError("");

    try {
      const params = new URLSearchParams({
        category,
        search: appliedSearch,
        page: String(page),
        limit: String(PAGE_LIMIT),
      });

      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const response = await apiFetch(
        `/api/admin/transactions?${params.toString()}`
      );

      if (requestId !== historyRequest.current) return;

      if (!response?.success) {
        throw new Error(response?.message || "Unable to load transactions");
      }

      setTransactions(response.transactions || []);
      setTotalCount(response.totalCount || 0);
      setTotalPages(Math.max(1, response.totalPages || 1));
    } catch (error) {
      if (requestId !== historyRequest.current) return;
      setTableError(error.message || "Unable to load transactions");
    } finally {
      if (requestId === historyRequest.current) setLoading(false);
    }
  }, [category, appliedSearch, startDate, endDate, page]);

  useEffect(() => {
    loadHistory();
    return () => {
      historyRequest.current += 1;
    };
  }, [loadHistory]);

  // ---------------------------------------------------------------------------
  // SEARCH DEBOUNCE
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // ---------------------------------------------------------------------------
  // GROUP CURRENT RESPONSE BY ORDER ID
  // ---------------------------------------------------------------------------

  const groupedTransactions = useMemo(
    () => groupTransactions(transactions),
    [transactions]
  );

  // ---------------------------------------------------------------------------
  // SUMMARY CARDS
  // ---------------------------------------------------------------------------

  const summaryCards = useMemo(() => {
    const data = summary || {};

    return [
      {
        title: "Charging Collections",
        metric: data.chargingCollections || {},
        icon: EvStationIcon,
        color: "#15803d",
        bg: "#dcfce7",
      },
      {
        title: "Wallet Top-ups",
        metric: data.walletTopups || {},
        icon: AccountBalanceWalletIcon,
        color: "#1d4ed8",
        bg: "#dbeafe",
      },
      {
        title: "Wallet Refunds",
        metric: data.walletRefunds || {},
        icon: ReplayIcon,
        color: "#7e22ce",
        bg: "#f3e8ff",
      },
      {
        title: "Bank Refunds",
        metric: data.bankRefunds || {},
        icon: AccountBalanceIcon,
        color: "#9333ea",
        bg: "#f3e8ff",
      },
      {
        title: "Admin Credits",
        metric: data.adminCredits || {},
        icon: TrendingUpIcon,
        color: "#0f766e",
        bg: "#ccfbf1",
      },
      {
        title: "Admin Debits",
        metric: data.adminDebits || {},
        icon: TrendingDownIcon,
        color: "#c2410c",
        bg: "#ffedd5",
      },
    ];
  }, [summary]);

  // ---------------------------------------------------------------------------
  // FILTERS
  // ---------------------------------------------------------------------------

  const clearFilters = () => {
    setCategory("all");
    setSearch("");
    setAppliedSearch("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const hasFilters = Boolean(
    category !== "all" || search || startDate || endDate
  );

  const refreshAll = () => {
    loadSummary();
    loadHistory();
  };

  // ---------------------------------------------------------------------------
  // BANK REFUND
  // ---------------------------------------------------------------------------

  const openRefundConfirmation = (txn) => {
    setRefundTarget(txn);
    setRefundDialogOpen(true);
  };

  const closeRefundConfirmation = () => {
    if (refundLoading) return;
    setRefundDialogOpen(false);
    setRefundTarget(null);
  };

  const processBankRefund = async () => {
    if (!refundTarget?._id) return;

    setRefundLoading(true);

    try {
      const response = await apiFetch(
        "/api/payment/process-initiated-refund",
        {
          method: "POST",
          body: JSON.stringify({ refundDocId: refundTarget._id }),
        }
      );

      if (!response?.success) {
        throw new Error(response?.message || "Unable to process refund");
      }

      setRefundDialogOpen(false);
      setRefundTarget(null);
      setNotice({
        type: "success",
        message: "Refund request submitted to Cashfree.",
      });

      loadHistory();
      loadSummary();
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to process refund",
      });
    } finally {
      setRefundLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // PAGINATION
  // ---------------------------------------------------------------------------

  const pageNumbers = useMemo(() => {
    const count = Math.min(5, totalPages);
    let first = Math.max(1, page - 2);

    if (first + count - 1 > totalPages) {
      first = Math.max(1, totalPages - count + 1);
    }

    return Array.from({ length: count }, (_, i) => first + i);
  }, [page, totalPages]);

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: 1900,
        mx: "auto",
        px: { xs: 1.2, sm: 2.5, lg: 3.5 },
        py: { xs: 1.5, sm: 2.5, lg: 3 },
        fontFamily: FONT,
        color: "#0f172a",
        "& *": { fontFamily: FONT },
      }}
    >
      {/* HEADER */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        spacing={1.5}
        mb={2.5}
      >
        <Stack direction="row" spacing={1.3} alignItems="center">
          <Box
            sx={{
              width: { xs: 40, sm: 48 },
              height: { xs: 40, sm: 48 },
              borderRadius: 2.5,
              backgroundColor: "#eff6ff",
              color: "#2563eb",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <ReceiptLongIcon sx={{ fontSize: { xs: 23, sm: 27 } }} />
          </Box>
          <Typography
            sx={{
              fontSize: { xs: 21, sm: 27, lg: 30 },
              fontWeight: 900,
              letterSpacing: -0.7,
              lineHeight: 1.15,
            }}
          >
            Transactions
          </Typography>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1}>
          <Chip
            label={`${totalCount.toLocaleString("en-IN")} records`}
            sx={{
              display: { xs: "none", sm: "flex" },
              fontSize: 12,
              fontWeight: 800,
              backgroundColor: "#f1f5f9",
              height: 32,
            }}
          />
          <Tooltip title="Refresh">
            <span>
              <IconButton
                onClick={refreshAll}
                disabled={summaryLoading || loading}
                sx={{
                  width: 42,
                  height: 42,
                  border: "1px solid #e2e8f0",
                  borderRadius: 2,
                }}
              >
                {summaryLoading || loading
                  ? <CircularProgress size={19} />
                  : <RefreshIcon />}
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>

      {/* SUMMARY ACCORDION */}
      <Accordion
        expanded={summaryExpanded}
        onChange={(_, expanded) => setSummaryExpanded(expanded)}
        disableGutters
        elevation={0}
        sx={{
          mb: 2,
          border: "1px solid #e2e8f0",
          borderRadius: "12px !important",
          overflow: "hidden",
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          sx={{
            minHeight: 58,
            px: { xs: 1.7, sm: 2.5 },
            "& .MuiAccordionSummary-content": {
              alignItems: "center",
              justifyContent: "space-between",
              my: 1.3,
            },
          }}
        >
          <Box>
            <Typography sx={{ fontSize: { xs: 15, sm: 17 }, fontWeight: 900 }}>
              Financial Summary
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#64748b", mt: 0.2 }}>
              {PERIODS.find((p) => p.value === summaryPeriod)?.label}
            </Typography>
          </Box>

          <FormControl
            size="small"
            onClick={(event) => event.stopPropagation()}
            onFocus={(event) => event.stopPropagation()}
            sx={{ minWidth: { xs: 125, sm: 155 }, mr: 1 }}
          >
            <Select
              value={summaryPeriod}
              onChange={(event) => setSummaryPeriod(event.target.value)}
              sx={{
                height: 38,
                fontSize: 12,
                fontWeight: 800,
                borderRadius: 2,
              }}
            >
              {PERIODS.map((period) => (
                <MenuItem key={period.value} value={period.value} sx={{ fontSize: 12 }}>
                  {period.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </AccordionSummary>

        <AccordionDetails sx={{ px: { xs: 1.3, sm: 2.5 }, pb: 2.5 }}>
          {summaryError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {summaryError}
              <Button size="small" onClick={loadSummary} sx={{ ml: 1 }}>
                Retry
              </Button>
            </Alert>
          )}

          <Grid container spacing={1.5}>
            {summaryCards.map((card) => (
              <Grid item xs={12} sm={6} lg={4} xl={2} key={card.title}>
                {summaryLoading && !summary ? (
                  <Card
                    elevation={0}
                    sx={{
                      height: 230,
                      p: 2,
                      border: "1px solid #e2e8f0",
                      borderRadius: 3,
                    }}
                  >
                    <Skeleton width="65%" height={22} />
                    <Skeleton width="85%" height={38} sx={{ mt: 2 }} />
                    <Skeleton width="55%" height={20} />
                    <Skeleton width="100%" height={80} sx={{ mt: 2 }} />
                  </Card>
                ) : (
                  <SummaryCard {...card} />
                )}
              </Grid>
            ))}
          </Grid>
        </AccordionDetails>
      </Accordion>

      {/* FILTER ACCORDION */}
      <Accordion
        expanded={filtersExpanded}
        onChange={(_, expanded) => setFiltersExpanded(expanded)}
        disableGutters
        elevation={0}
        sx={{
          mb: 2,
          border: "1px solid #e2e8f0",
          borderRadius: "12px !important",
          overflow: "hidden",
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          sx={{
            minHeight: 58,
            px: { xs: 1.7, sm: 2.5 },
            "& .MuiAccordionSummary-content": {
              alignItems: "center",
              my: 1.3,
            },
          }}
        >
          <Typography sx={{ fontSize: { xs: 15, sm: 17 }, fontWeight: 900 }}>
            Filters
          </Typography>
          {hasFilters && (
            <Chip
              label="Active"
              size="small"
              sx={{
                ml: 1.2,
                height: 23,
                fontSize: 10,
                fontWeight: 800,
                color: "#1d4ed8",
                backgroundColor: "#dbeafe",
              }}
            />
          )}
        </AccordionSummary>

        <AccordionDetails sx={{ px: { xs: 1.5, sm: 2.5 }, pb: 2.5 }}>
          <Grid container spacing={1.5}>
            <Grid item xs={12} sm={6} md={3}>
              <Typography sx={{ fontSize: 11, fontWeight: 800, mb: 0.7, color: "#475569" }}>
                CATEGORY
              </Typography>
              <FormControl fullWidth size="small">
                <Select
                  value={category}
                  onChange={(event) => {
                    setCategory(event.target.value);
                    setPage(1);
                  }}
                  sx={{ borderRadius: 2, fontSize: 13 }}
                >
                  {CATEGORIES.map((item) => (
                    <MenuItem key={item.value} value={item.value} sx={{ fontSize: 13 }}>
                      {item.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Typography sx={{ fontSize: 11, fontWeight: 800, mb: 0.7, color: "#475569" }}>
                SEARCH
              </Typography>
              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Customer, mobile, order ID..."
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 19, color: "#64748b" }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    fontSize: 13,
                  },
                }}
              />
            </Grid>

            <Grid item xs={6} sm={6} md={2}>
              <Typography sx={{ fontSize: 11, fontWeight: 800, mb: 0.7, color: "#475569" }}>
                FROM
              </Typography>
              <TextField
                fullWidth
                type="date"
                size="small"
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setPage(1);
                }}
                inputProps={{ max: endDate || undefined }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    fontSize: 13,
                  },
                }}
              />
            </Grid>

            <Grid item xs={6} sm={6} md={2}>
              <Typography sx={{ fontSize: 11, fontWeight: 800, mb: 0.7, color: "#475569" }}>
                TO
              </Typography>
              <TextField
                fullWidth
                type="date"
                size="small"
                value={endDate}
                onChange={(event) => {
                  setEndDate(event.target.value);
                  setPage(1);
                }}
                inputProps={{ min: startDate || undefined }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    fontSize: 13,
                  },
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={2} display="flex" alignItems="flex-end">
              <Button
                fullWidth
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={loadHistory}
                disabled={loading}
                sx={{
                  height: 40,
                  borderRadius: 2,
                  fontSize: 12,
                  fontWeight: 800,
                  textTransform: "none",
                }}
              >
                Refresh
              </Button>
            </Grid>
          </Grid>

          {hasFilters && (
            <Stack direction="row" justifyContent="flex-end" mt={1.5}>
              <Button
                size="small"
                onClick={clearFilters}
                sx={{ fontSize: 12, fontWeight: 800, textTransform: "none" }}
              >
                Clear filters
              </Button>
            </Stack>
          )}
        </AccordionDetails>
      </Accordion>

      {/* LEDGER */}
      <Paper
        elevation={0}
        sx={{
          border: "1px solid #e2e8f0",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ px: { xs: 1.7, sm: 2.5 }, py: 1.8 }}
        >
          <Box>
            <Typography sx={{ fontSize: { xs: 15, sm: 17 }, fontWeight: 900 }}>
              Transaction Ledger
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#64748b", mt: 0.3 }}>
              {groupedTransactions.length} orders on this page
            </Typography>
          </Box>
          <Chip
            label={`${totalCount.toLocaleString("en-IN")} records`}
            sx={{
              height: 28,
              fontSize: 11,
              fontWeight: 800,
              backgroundColor: "#eff6ff",
              color: "#1d4ed8",
            }}
          />
        </Stack>

        <Divider />

        {tableError && (
          <Alert severity="error" sx={{ m: 2 }}>
            {tableError}
            <Button size="small" onClick={loadHistory} sx={{ ml: 1 }}>
              Retry
            </Button>
          </Alert>
        )}

        {isMobile ? (
          <Box sx={{ p: 1.2 }}>
            {loading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <Skeleton
                  key={index}
                  variant="rounded"
                  height={105}
                  sx={{ mb: 1.2, borderRadius: 2 }}
                />
              ))
            ) : groupedTransactions.length === 0 ? (
              <Box sx={{ py: 7, textAlign: "center" }}>
                <ReceiptLongIcon sx={{ fontSize: 40, color: "#cbd5e1" }} />
                <Typography sx={{ fontSize: 15, fontWeight: 800, mt: 1 }}>
                  No transactions found
                </Typography>
              </Box>
            ) : (
              groupedTransactions.map((group) => {
                const latest = group.latestRecord;
                const primaryCategory = categoryConfig(latest);
                const allStatuses = group.statuses;

                return (
                  <Paper
                    key={group.key}
                    elevation={0}
                    onClick={() => setSelectedGroup(group)}
                    sx={{
                      p: 1.6,
                      mb: 1.2,
                      border: "1px solid #e2e8f0",
                      borderRadius: 2.5,
                      cursor: "pointer",
                      "&:active": { backgroundColor: "#f8fafc" },
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" spacing={1}>
                      <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            fontSize: 12,
                            fontWeight: 900,
                            backgroundColor: avatarColor(group.userName),
                          }}
                        >
                          {initials(group.userName)}
                        </Avatar>
                        <Box minWidth={0}>
                          <Typography sx={{ fontSize: 13, fontWeight: 900 }} noWrap>
                            {group.userName}
                          </Typography>
                          <Typography sx={{ fontSize: 11, color: "#64748b" }} noWrap>
                            {group.userMobile}
                          </Typography>
                        </Box>
                      </Stack>
                      <Typography
                        sx={{
                          fontSize: 15,
                          fontWeight: 900,
                          whiteSpace: "nowrap",
                          color: group.netAmount >= 0 ? "#15803d" : "#dc2626",
                        }}
                      >
                        {group.netAmount >= 0 ? "+" : "−"}
                        {money(Math.abs(group.netAmount))}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      spacing={1}
                      mt={1.3}
                    >
                      <Box minWidth={0}>
                        <Typography
                          sx={{
                            fontSize: 11,
                            fontWeight: 800,
                            color: "#334155",
                            fontFamily: "monospace",
                          }}
                          noWrap
                        >
                          {group.orderId || "No Order ID"}
                        </Typography>
                        <Typography sx={{ fontSize: 10, color: "#64748b", mt: 0.3 }}>
                          {group.records.length} transaction entries · {dateShort(group.latestDate)}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" justifyContent="flex-end">
                        {allStatuses.slice(0, 2).map((status) => (
                          <StatusBadge key={status} status={status} />
                        ))}
                        {allStatuses.length > 2 && (
                          <Chip label={`+${allStatuses.length - 2}`} size="small" />
                        )}
                      </Stack>
                    </Stack>

                    <Stack direction="row" spacing={1} mt={1.2} alignItems="center">
                      <Chip
                        icon={<primaryCategory.icon />}
                        label={primaryCategory.label}
                        size="small"
                        sx={{
                          height: 24,
                          backgroundColor: primaryCategory.bg,
                          color: primaryCategory.color,
                          fontSize: 10,
                          fontWeight: 800,
                          "& .MuiChip-icon": { color: primaryCategory.color, fontSize: 14 },
                        }}
                      />
                      <Typography sx={{ fontSize: 10, color: "#64748b" }}>
                        Tap to view full flow
                      </Typography>
                    </Stack>
                  </Paper>
                );
              })
            )}
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="medium" sx={{ minWidth: 1050 }}>
              <TableHead>
                <TableRow>
                  {["Customer", "Order ID", "Entries", "Credits", "Debits", "Net Flow", "Latest Activity", "Status"].map((heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        py: 1.7,
                        px: 2,
                        backgroundColor: "#f8fafc",
                        color: "#475569",
                        fontSize: 11,
                        fontWeight: 900,
                        textTransform: "uppercase",
                        whiteSpace: "nowrap",
                        borderBottom: "1px solid #e2e8f0",
                      }}
                    >
                      {heading}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 8 }).map((__, cell) => (
                        <TableCell key={cell} sx={{ py: 2 }}>
                          <Skeleton width={cell === 0 ? 150 : 90} height={20} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : groupedTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                      <ReceiptLongIcon sx={{ fontSize: 42, color: "#cbd5e1" }} />
                      <Typography sx={{ fontSize: 15, fontWeight: 800, mt: 1 }}>
                        No transactions found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  groupedTransactions.map((group) => (
                    <TableRow
                      key={group.key}
                      hover
                      onClick={() => setSelectedGroup(group)}
                      sx={{
                        cursor: "pointer",
                        "&:nth-of-type(even)": { backgroundColor: "#fafcff" },
                        "&:hover": { backgroundColor: "#eff6ff !important" },
                      }}
                    >
                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Stack direction="row" alignItems="center" spacing={1.2}>
                          <Avatar
                            sx={{
                              width: 38,
                              height: 38,
                              fontSize: 12,
                              fontWeight: 900,
                              backgroundColor: avatarColor(group.userName),
                            }}
                          >
                            {initials(group.userName)}
                          </Avatar>
                          <Box>
                            <Typography sx={{ fontSize: 13, fontWeight: 900 }}>
                              {group.userName}
                            </Typography>
                            <Typography sx={{ fontSize: 11, color: "#64748b" }}>
                              {group.userMobile}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Typography
                          sx={{
                            fontSize: 12,
                            fontWeight: 800,
                            fontFamily: "monospace",
                            color: "#334155",
                            maxWidth: 190,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {group.orderId || "—"}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Chip
                          label={`${group.records.length} entries`}
                          size="small"
                          sx={{ fontSize: 11, fontWeight: 800 }}
                        />
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "#15803d" }}>
                          {money(group.creditTotal)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 800, color: "#dc2626" }}>
                          {money(group.debitTotal)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Typography
                          sx={{
                            fontSize: 14,
                            fontWeight: 900,
                            color: group.netAmount >= 0 ? "#15803d" : "#dc2626",
                          }}
                        >
                          {group.netAmount >= 0 ? "+" : "−"}
                          {money(Math.abs(group.netAmount))}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                          {dateTime(group.latestDate)}
                        </Typography>
                      </TableCell>

                      <TableCell sx={{ px: 2, py: 1.8 }}>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                          {group.statuses.slice(0, 2).map((status) => (
                            <StatusBadge key={status} status={status} />
                          ))}
                          {group.statuses.length > 2 && (
                            <Chip label={`+${group.statuses.length - 2}`} size="small" />
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* PAGINATION */}
        <Divider />
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems="center"
          spacing={1.5}
          sx={{ px: 2, py: 1.7, backgroundColor: "#f8fafc" }}
        >
          <Typography sx={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
            {totalCount.toLocaleString("en-IN")} transaction records · Page {page} of {totalPages}
          </Typography>

          <Stack direction="row" alignItems="center" spacing={0.6}>
            <IconButton
              size="small"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              sx={{ border: "1px solid #e2e8f0", borderRadius: 1.5 }}
            >
              <KeyboardArrowLeftIcon />
            </IconButton>

            {pageNumbers.map((number) => (
              <Button
                key={number}
                size="small"
                disabled={loading}
                onClick={() => setPage(number)}
                sx={{
                  minWidth: 34,
                  height: 34,
                  borderRadius: 1.5,
                  fontSize: 12,
                  fontWeight: 900,
                  color: page === number ? "#fff" : "#334155",
                  backgroundColor: page === number ? "#2563eb" : "#fff",
                  border: "1px solid",
                  borderColor: page === number ? "#2563eb" : "#e2e8f0",
                  "&:hover": {
                    backgroundColor: page === number ? "#1d4ed8" : "#eff6ff",
                  },
                }}
              >
                {number}
              </Button>
            ))}

            <IconButton
              size="small"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              sx={{ border: "1px solid #e2e8f0", borderRadius: 1.5 }}
            >
              <KeyboardArrowRightIcon />
            </IconButton>
          </Stack>
        </Stack>
      </Paper>

      {/* ORDER FLOW DRAWER */}
      <OrderDrawer
        group={selectedGroup}
        onClose={() => setSelectedGroup(null)}
        onProcessRefund={openRefundConfirmation}
      />

      {/* REFUND CONFIRMATION */}
      <Dialog
        open={refundDialogOpen}
        onClose={closeRefundConfirmation}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontSize: 17, fontWeight: 900 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <WarningAmberIcon sx={{ color: "#ea580c" }} />
            Process Bank Refund
          </Stack>
        </DialogTitle>

        <DialogContent>
          {refundTarget && (
            <>
              <Alert severity="warning" sx={{ mb: 2, fontSize: 12 }}>
                This sends a real refund request to Cashfree.
              </Alert>

              <DetailLine label="Customer" value={refundTarget.userName} />
              <DetailLine label="Mobile" value={refundTarget.userMobile} />
              <DetailLine label="Amount" value={money(refundTarget.amount)} />
              <DetailLine label="Order ID" value={refundTarget.orderId} mono />
              <DetailLine label="Refund ID" value={refundTarget.refundId} mono />
              <DetailLine label="Status" value={refundTarget.status} />
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            fullWidth
            variant="outlined"
            onClick={closeRefundConfirmation}
            disabled={refundLoading}
            sx={{ borderRadius: 2, fontWeight: 800, textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            fullWidth
            variant="contained"
            onClick={processBankRefund}
            disabled={refundLoading}
            startIcon={
              refundLoading
                ? <CircularProgress size={15} color="inherit" />
                : <SendIcon />
            }
            sx={{
              borderRadius: 2,
              fontWeight: 900,
              textTransform: "none",
              backgroundColor: "#ea580c",
              "&:hover": { backgroundColor: "#c2410c" },
            }}
          >
            {refundLoading ? "Processing..." : "Confirm Refund"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* FEEDBACK */}
      {notice && (
        <Box
          sx={{
            position: "fixed",
            zIndex: 1600,
            left: "50%",
            bottom: 22,
            transform: "translateX(-50%)",
            width: { xs: "calc(100% - 24px)", sm: 460 },
          }}
        >
          <Alert
            severity={notice.type}
            onClose={() => setNotice(null)}
            sx={{ borderRadius: 2.5, boxShadow: "0 8px 28px #0f172a22" }}
          >
            {notice.message}
          </Alert>
        </Box>
      )}
    </Box>
  );
}
