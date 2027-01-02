import * as React from 'react';
import { Button, Divider, Menu, MenuItem, Stack } from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';

export function TableMenubar({ config, reset }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [activeMenu, setActiveMenu] = React.useState(null);

  const handleOpen = (event, title) => {
    setAnchorEl(event.currentTarget);
    setActiveMenu(title);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setActiveMenu(null);
  };

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.5}
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        px: 1,
        py: 0.5,
        bgcolor: 'background.paper',
      }}
    >
      {config.map((menu) => (
        <React.Fragment key={menu.title}>
          <Button
            size="small"
            color="inherit"
            endIcon={<KeyboardArrowDownIcon fontSize="small" />}
            onClick={(e) => handleOpen(e, menu.title)}
          >
            {menu.title}
          </Button>
          <Menu
            anchorEl={anchorEl}
            open={activeMenu === menu.title}
            onClose={handleClose}
          >
            {menu.items.map((item, idx) =>
              item.separator ? (
                <Divider key={idx} />
              ) : (
                <MenuItem
                  key={idx}
                  onClick={(e) => {
                    handleClose();
                    item.action(e);
                  }}
                >
                  {item.label}
                </MenuItem>
              )
            )}
          </Menu>
        </React.Fragment>
      ))}
      <Button
        size="small"
        color="error"
        onClick={(e) => {
          e.preventDefault();
          reset?.();
        }}
      >
        Reset
      </Button>
    </Stack>
  );
}
