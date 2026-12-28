import { useState, useEffect, useRef, useContext } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Snackbar,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import { useApi } from '@/core/contexts/api.context';
import { AuthContext } from '@/core/contexts/auth.context';
import { apiurls } from '@/core/api/api.urls';
import axios from 'axios';

const defaultPdfTitle = 'THE REPROGRAPHICS CENTRE';
const previousDefaultPdfTitle = 'SRM Xerox & DTP Management';

export default function Settings() {
  const { settings, shops } = useApi();
  const auth = useContext(AuthContext);
  const user = auth?.user;

  const isSuperAdmin = user?.role === 'super_admin';
  const userShopId = user?.shop
    ? typeof user.shop === 'object'
      ? user.shop._id || user.shop.id
      : String(user.shop)
    : null;

  const [selectedShop, setSelectedShop] = useState(
    isSuperAdmin ? 'global' : userShopId || 'global'
  );
  const [activeTab, setActiveTab] = useState('general');

  const [srmCollegeEmail, setSrmCollegeEmail] = useState('');
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfPaperSize, setPdfPaperSize] = useState('A5 Landscape');
  const [pdfMargin, setPdfMargin] = useState(30);
  const [pdfLogoSize, setPdfLogoSize] = useState(45);
  const [pdfCustomWidth, setPdfCustomWidth] = useState(80);
  const [pdfCustomHeight, setPdfCustomHeight] = useState(200);

  const [saving, setSaving] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const debounceRef = useRef(null);

  useEffect(() => {
    if (isSuperAdmin && shops?.fetch) {
      shops.fetch();
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (settings) {
      const shopArg = selectedShop === 'global' ? null : selectedShop;
      settings.fetch(shopArg);
    }
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [selectedShop]);

  const loadDefaults = () => {
    if (settings?.config) {
      setSrmCollegeEmail(settings.config.srmCollegeEmail ?? '');
      const savedPdfTitle = settings.config.pdfTitle;
      setPdfTitle(
        !savedPdfTitle || savedPdfTitle === previousDefaultPdfTitle
          ? defaultPdfTitle
          : savedPdfTitle
      );
      setPdfPaperSize(settings.config.pdfPaperSize ?? 'A5 Landscape');
      setPdfMargin(settings.config.pdfMargin ?? 30);
      setPdfLogoSize(settings.config.pdfLogoSize ?? 45);
      setPdfCustomWidth(settings.config.pdfCustomWidth ?? 80);
      setPdfCustomHeight(settings.config.pdfCustomHeight ?? 200);
    }
  };

  useEffect(() => {
    loadDefaults();
  }, [settings?.config]);

  const isDirty =
    srmCollegeEmail !== (settings?.config?.srmCollegeEmail ?? '') ||
    pdfTitle !==
      (settings?.config?.pdfTitle === previousDefaultPdfTitle
        ? defaultPdfTitle
        : settings?.config?.pdfTitle ?? defaultPdfTitle) ||
    pdfPaperSize !== (settings?.config?.pdfPaperSize ?? 'A5 Landscape') ||
    Number(pdfMargin) !== (settings?.config?.pdfMargin ?? 30) ||
    Number(pdfLogoSize) !== (settings?.config?.pdfLogoSize ?? 45) ||
    Number(pdfCustomWidth) !== (settings?.config?.pdfCustomWidth ?? 80) ||
    Number(pdfCustomHeight) !== (settings?.config?.pdfCustomHeight ?? 200);

  const loadPreview = async () => {
    setPreviewLoading(true);
    try {
      const response = await axios.post(
        apiurls.settings.previewPdf.url(),
        {
          srmCollegeEmail,
          pdfTitle,
          pdfPaperSize,
          pdfMargin: Number(pdfMargin) || 30,
          pdfLogoSize: Number(pdfLogoSize) || 45,
          pdfCustomWidth: Number(pdfCustomWidth) || 80,
          pdfCustomHeight: Number(pdfCustomHeight) || 200,
          shop: selectedShop === 'global' ? null : selectedShop,
        },
        {
          withCredentials: true,
          responseType: 'blob',
        }
      );

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(url);
    } catch (err) {
      console.error('Failed to load PDF preview', err);
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      loadPreview();
    }, 800);
  }, [
    pdfTitle,
    pdfPaperSize,
    pdfMargin,
    pdfLogoSize,
    pdfCustomWidth,
    pdfCustomHeight,
    srmCollegeEmail,
    selectedShop,
  ]);

  const handleSave = async () => {
    if (!srmCollegeEmail.trim() || !pdfTitle.trim()) return;
    setSaving(true);
    try {
      const shopArg = selectedShop === 'global' ? null : selectedShop;
      await settings.update({
        srmCollegeEmail: srmCollegeEmail.trim(),
        pdfTitle: pdfTitle.trim(),
        pdfPaperSize,
        pdfMargin: Number(pdfMargin),
        pdfLogoSize: Number(pdfLogoSize),
        pdfCustomWidth: Number(pdfCustomWidth),
        pdfCustomHeight: Number(pdfCustomHeight),
        shop: shopArg,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (settings?.loading && !settings?.config) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', pt: 5, px: 2 }}>
        <Card sx={{ width: '100%', maxWidth: 448 }}>
          <CardContent>
            <Skeleton variant="rounded" height={96} />
          </CardContent>
        </Card>
      </Box>
    );
  }

  const isReadonly = !settings?.allowEdit;
  const shopList = shops?.state || [];
  const currentShopObj = shopList.find(
    (s) => (s._id || s.id) === (selectedShop === 'global' ? null : selectedShop)
  );

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 2.5,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <StorefrontOutlinedIcon fontSize="small" />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Typography variant="subtitle1" fontWeight={600}>
                    Shop Configuration Scope
                  </Typography>
                  <Chip
                    size="small"
                    label={selectedShop === 'global' ? 'Global Default' : 'Shop Specific'}
                    color={selectedShop === 'global' ? 'default' : 'primary'}
                    variant={selectedShop === 'global' ? 'outlined' : 'filled'}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  {isSuperAdmin
                    ? 'Select a shop to adapt its unique billing format, receipt sizing (80mm/110mm/A4/A5), and margins.'
                    : `Configuring bill sizing and format tailored specifically for ${currentShopObj?.name || 'your assigned counter'}.`}
                </Typography>
              </Box>
            </Stack>

            {isSuperAdmin && (
              <FormControl size="small" sx={{ width: { xs: '100%', sm: 260 } }}>
                <InputLabel id="settings-shop-scope-label">Target Shop</InputLabel>
                <Select
                  labelId="settings-shop-scope-label"
                  label="Target Shop"
                  value={selectedShop}
                  onChange={(e) => setSelectedShop(e.target.value)}
                >
                  <MenuItem value="global">Global Default (All Shops)</MenuItem>
                  {shopList.map((shop) => (
                    <MenuItem key={shop._id || shop.id} value={shop._id || shop.id}>
                      {shop.name} ({shop.code})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Tabs
            orientation="vertical"
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            sx={{ borderRight: { md: 1 }, borderColor: 'divider' }}
          >
            <Tab
              value="general"
              icon={<SettingsOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="General Configuration"
              sx={{ justifyContent: 'flex-start' }}
            />
            <Tab
              value="invoice"
              icon={<PrintOutlinedIcon fontSize="small" />}
              iconPosition="start"
              label="Bill Format & Sizing"
              sx={{ justifyContent: 'flex-start' }}
            />
          </Tabs>
        </Grid>

        <Grid size={{ xs: 12, md: 9 }}>
          {activeTab === 'general' && (
            <Card>
              <CardHeader
                title="General Configuration"
                subheader="Basic settings for the Xerox management system."
                sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}
              />
              <CardContent sx={{ pt: 3 }}>
                <Stack spacing={1.5} sx={{ maxWidth: 448 }}>
                  <Typography
                    component="label"
                    htmlFor="srmCollegeEmail"
                    variant="body2"
                    fontWeight={600}
                    display="block"
                  >
                    SRM College Official Email
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    This email is shown in the order modals, instructing users where to securely
                    send file attachments for printing.
                  </Typography>
                  <TextField
                    id="srmCollegeEmail"
                    size="small"
                    type="email"
                    placeholder="e.g. srmxerox@srmist.edu.in"
                    value={srmCollegeEmail}
                    onChange={(e) => setSrmCollegeEmail(e.target.value)}
                    disabled={isReadonly}
                  />
                </Stack>
              </CardContent>
            </Card>
          )}

          {activeTab === 'invoice' && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, xl: 6 }}>
                <Card>
                  <CardHeader
                    title="Bill & Invoice Layout"
                    subheader="Configure 80mm/110mm thermal rolls, A4/A5 paper, or custom sizing."
                    action={
                      <Chip
                        size="small"
                        color={
                          pdfPaperSize.includes('80mm') || pdfPaperSize.includes('110mm')
                            ? 'warning'
                            : pdfPaperSize === 'Custom'
                              ? 'secondary'
                              : 'info'
                        }
                        label={
                          pdfPaperSize.includes('80mm') || pdfPaperSize.includes('110mm')
                            ? 'Thermal POS Slip'
                            : pdfPaperSize === 'Custom'
                              ? 'Custom Dimensions'
                              : 'Document Invoice'
                        }
                      />
                    }
                    sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}
                  />

                  <CardContent sx={{ pt: 3 }}>
                    <Stack spacing={3}>
                      <Box>
                        <TextField
                          id="pdfTitle"
                          fullWidth
                          size="small"
                          label="Invoice Heading / Shop Title"
                          placeholder={defaultPdfTitle}
                          value={pdfTitle}
                          onChange={(e) => setPdfTitle(e.target.value)}
                          disabled={isReadonly}
                          helperText="This bold title is printed at the top of generated invoices or thermal receipts."
                        />
                      </Box>

                      <FormControl fullWidth size="small" disabled={isReadonly}>
                        <Typography
                          component="label"
                          htmlFor="bill-sizing-select"
                          variant="body2"
                          fontWeight={600}
                          display="block"
                          sx={{ mb: 0.75 }}
                        >
                          Bill Sizing Option
                        </Typography>
                        <Select
                          id="bill-sizing-select"
                          value={pdfPaperSize}
                          onChange={(e) => setPdfPaperSize(e.target.value)}
                        >
                          <MenuItem value="80mm">
                            80mm Thermal Receipt (Standard 3-inch POS Roll)
                          </MenuItem>
                          <MenuItem value="110mm">
                            110mm Wide Thermal Receipt (4-inch POS Roll)
                          </MenuItem>
                          <MenuItem value="A4 Portrait">
                            A4 Portrait (Standard Corporate Document)
                          </MenuItem>
                          <MenuItem value="A4 Landscape">
                            A4 Landscape (Horizontal Sheet)
                          </MenuItem>
                          <MenuItem value="A5 Landscape">
                            A5 Landscape (Horizontal Half-Sheet)
                          </MenuItem>
                          <MenuItem value="A5 Portrait">
                            A5 Portrait (Vertical Half-Sheet)
                          </MenuItem>
                          <MenuItem value="Custom">
                            Custom Sizing (Enter Width &amp; Height in mm)
                          </MenuItem>
                        </Select>
                      </FormControl>

                      {pdfPaperSize === 'Custom' && (
                        <Paper
                          variant="outlined"
                          sx={{ p: 2, borderStyle: 'dashed', borderColor: 'primary.main' }}
                        >
                          <Stack spacing={2}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'primary.main' }}>
                              <TuneOutlinedIcon fontSize="small" />
                              <Typography variant="body2" fontWeight={600}>
                                Custom Page Dimensions
                              </Typography>
                            </Stack>
                            <Grid container spacing={2}>
                              <Grid size={{ xs: 6 }}>
                                <TextField
                                  fullWidth
                                  size="small"
                                  type="number"
                                  label="Width (mm)"
                                  placeholder="e.g. 80"
                                  slotProps={{ htmlInput: { min: 20, max: 500 } }}
                                  value={pdfCustomWidth}
                                  onChange={(e) => setPdfCustomWidth(e.target.value)}
                                  disabled={isReadonly}
                                  helperText="Standard POS: 80mm"
                                />
                              </Grid>
                              <Grid size={{ xs: 6 }}>
                                <TextField
                                  fullWidth
                                  size="small"
                                  type="number"
                                  label="Height (mm)"
                                  placeholder="e.g. 200"
                                  slotProps={{ htmlInput: { min: 20, max: 1000 } }}
                                  value={pdfCustomHeight}
                                  onChange={(e) => setPdfCustomHeight(e.target.value)}
                                  disabled={isReadonly}
                                  helperText="Standard Roll: 200mm"
                                />
                              </Grid>
                            </Grid>
                          </Stack>
                        </Paper>
                      )}

                      <Grid container spacing={2}>
                        <Grid size={{ xs: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            type="number"
                            label="Border Margin (px)"
                            slotProps={{ htmlInput: { min: 0, max: 100 } }}
                            value={pdfMargin}
                            onChange={(e) => setPdfMargin(e.target.value)}
                            disabled={isReadonly}
                            helperText={
                              pdfPaperSize.includes('80mm')
                                ? 'Recommended: 8 - 12 px'
                                : 'Recommended: 20 - 40 px'
                            }
                          />
                        </Grid>

                        <Grid size={{ xs: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            type="number"
                            label="Logo Size (px)"
                            slotProps={{ htmlInput: { min: 5, max: 150 } }}
                            value={pdfLogoSize}
                            onChange={(e) => setPdfLogoSize(e.target.value)}
                            disabled={isReadonly}
                            helperText={
                              pdfPaperSize.includes('80mm')
                                ? 'Recommended: 28 - 36 px'
                                : 'Recommended: 40 - 55 px'
                            }
                          />
                        </Grid>
                      </Grid>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, xl: 6 }}>
                <Card sx={{ height: 650, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  <CardHeader
                    title={
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <DescriptionOutlinedIcon color="primary" fontSize="small" />
                        <Typography variant="subtitle2" fontWeight={600}>
                          Live Bill Preview
                        </Typography>
                        <Chip size="small" variant="outlined" label={pdfPaperSize} />
                      </Stack>
                    }
                    action={
                      <IconButton size="small" onClick={loadPreview} disabled={previewLoading}>
                        {previewLoading ? <CircularProgress size={16} /> : <RefreshIcon fontSize="small" />}
                      </IconButton>
                    }
                    sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}
                  />
                  <CardContent sx={{ p: 0, flex: 1, position: 'relative', bgcolor: 'action.hover' }}>
                    {previewLoading && !previewUrl && (
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 1,
                        }}
                      >
                        <Stack spacing={1} sx={{ alignItems: 'center' }}>
                          <CircularProgress size={28} />
                          <Typography variant="body2" color="text.secondary">
                            Rendering {pdfPaperSize} Preview...
                          </Typography>
                        </Stack>
                      </Box>
                    )}

                    {previewUrl ? (
                      <Box
                        component="iframe"
                        src={`${previewUrl}#toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
                        title="Invoice Preview"
                        sx={{
                          width: '100%',
                          height: '100%',
                          border: 0,
                          position: 'absolute',
                          inset: 0,
                          pointerEvents: 'none',
                        }}
                      />
                    ) : (
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          Rendering preview for {pdfPaperSize}...
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}
        </Grid>
      </Grid>

      {isDirty && !isReadonly && (
        <Snackbar
          open
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Paper elevation={6} sx={{ px: 3, py: 1.5, borderRadius: 99 }}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" fontWeight={500}>
                You have unsaved changes{' '}
                {selectedShop !== 'global' ? 'for this shop' : 'for global settings'}
              </Typography>
              <Button variant="text" size="small" onClick={loadDefaults} disabled={saving}>
                Discard
              </Button>
              <Button
                variant="contained"
                size="small"
                onClick={handleSave}
                disabled={saving}
                startIcon={
                  saving ? <CircularProgress size={16} color="inherit" /> : <SaveOutlinedIcon fontSize="small" />
                }
              >
                {saving ? 'Saving' : 'Save Changes'}
              </Button>
            </Stack>
          </Paper>
        </Snackbar>
      )}
    </Stack>
  );
}
