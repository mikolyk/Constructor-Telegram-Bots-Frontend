import React, { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import { RouteID } from 'routes';

import Button, { type ButtonProps, buttonVariants } from 'components/ui/Button';

import reverse from 'utils/reverse';

export { buttonVariants as loginButtonVariants };

export interface LoginButtonProps extends Omit<ButtonProps, 'variant' | 'children'> {}

const LoginButton = forwardRef<HTMLButtonElement, LoginButtonProps>((props, ref) => {
  const { t } = useTranslation('components', { keyPrefix: 'loginButton' });
  const navigate = useNavigate();

  return (
    <Button
      {...props}
      ref={ref}
      variant='dark'
      onClick={() => navigate(reverse(RouteID.Login))}
    >
      {t('text')}
    </Button>
  );
});
LoginButton.displayName = 'LoginButton';

export default LoginButton;
