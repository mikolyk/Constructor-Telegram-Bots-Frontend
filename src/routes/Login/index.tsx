import React, { type FormEvent, type ReactElement, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type NavigateOptions, useNavigate } from 'react-router-dom';
import { LocalStorageKey } from 'enums/storage';

import { RouteID } from 'routes';

import Button from 'components/ui/Button';
import Page from 'components/ui/Page';
import SimpleInput from 'components/ui/SimpleInput';
import Spinner from 'components/ui/Spinner';
import { createMessageToast } from 'components/ui/ToastContainer';

import useLoginLoaderData from './hooks/useLoginRouteLoaderData';

import settings from 'settings';

import Telegram from 'assets/icons/telegram.svg';

import { UsersService } from 'api';

import reverse from 'utils/reverse';

const navigateOptions: NavigateOptions = {
  replace: true,
};

async function getErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data: any = await response.json();
    if (Array.isArray(data?.errors) && data.errors[0]?.detail) {
      return String(data.errors[0].detail);
    }
    if (typeof data?.detail === 'string') {
      return data.detail;
    }
  } catch {
    // Ignore invalid JSON and use the fallback message.
  }
  return fallback;
}

function Login(): ReactElement {
  const { t, i18n } = useTranslation<`${RouteID.Login}`, any>('login');

  const login = useLoginLoaderData();

  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (login.telegramSuccess === null) return;

    if (!login.telegramSuccess) {
      createMessageToast({
        message: t('messages.userLogin.error'),
        level: 'error',
      });
      navigate(reverse(RouteID.Home), navigateOptions);
      return;
    }

    createMessageToast({
      message: t('messages.userLogin.success'),
      level: 'success',
    });
    navigate(reverse(RouteID.TelegramBots), navigateOptions);
  }, [login.telegramSuccess]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!email.trim() || !password) {
      createMessageToast({
        message: t('messages.emailLogin.empty'),
        level: 'error',
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `/api/users/${mode === 'login' ? 'login-email' : 'register-email'}/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept-Language': i18n.language,
          },
          body: JSON.stringify({ email: email.trim(), password }),
        },
      );

      if (!response.ok) {
        const fallback: string = t(
          mode === 'login'
            ? 'messages.emailLogin.error'
            : 'messages.emailRegister.error',
        );
        createMessageToast({
          message:
            mode === 'login' && (response.status === 401 || response.status === 403)
              ? fallback
              : await getErrorMessage(response, fallback),
          level: 'error',
        });
        setLoading(false);
        return;
      }

      const data: { access_token: string; refresh_token: string } =
        await response.json();

      window.localStorage.setItem(LocalStorageKey.RefreshToken, data.refresh_token);
      window.localStorage.setItem(LocalStorageKey.AccessToken, data.access_token);

      createMessageToast({
        message: t(
          mode === 'login'
            ? 'messages.emailLogin.success'
            : 'messages.emailRegister.success',
        ),
        level: 'success',
      });
      navigate(reverse(RouteID.TelegramBots), navigateOptions);
    } catch {
      createMessageToast({
        message: t(
          mode === 'login'
            ? 'messages.emailLogin.error'
            : 'messages.emailRegister.error',
        ),
        level: 'error',
      });
      setLoading(false);
    }
  }

  async function handleTelegramLogin(): Promise<void> {
    if (!settings.TELEGRAM_LOGIN_CLIENT_ID) {
      createMessageToast({
        message: t('messages.telegramLogin.error'),
        level: 'error',
      });
      return;
    }

    const { data, error } = await UsersService.postUserLoginInit();

    if (error || !data) {
      createMessageToast({
        message: t('messages.telegramLogin.error'),
        level: 'error',
      });
      return;
    }

    const redirectURI: string = window.location.origin + reverse(RouteID.Login);

    const params = new URLSearchParams({
      response_type: 'code',
      scope: 'openid profile telegram:bot_access',
      client_id: settings.TELEGRAM_LOGIN_CLIENT_ID.toString(),
      code_challenge: data.code_challenge,
      code_challenge_method: 'S256',
      redirect_uri: redirectURI,
      lang: i18n.language,
    });

    localStorage.setItem(LocalStorageKey.TelegramLoginRedirectURI, redirectURI);
    window.location.href = `https://oauth.telegram.org/auth?${params.toString()}`;
  }

  if (login.telegramSuccess !== null) {
    return (
      <Page title={t('title')} flex className='flex-auto items-center justify-center'>
        <Spinner />
      </Page>
    );
  }

  return (
    <Page title={t('title')} flex className='flex-auto items-center justify-center'>
      <form
        onSubmit={handleSubmit}
        className='flex w-full max-w-sm flex-col gap-3 rounded-lg border border-outline bg-background p-5 shadow'
      >
        <h1 className='text-center text-2xl font-bold text-foreground'>
          {t(mode === 'login' ? 'emailForm.loginTitle' : 'emailForm.registerTitle')}
        </h1>

        <SimpleInput
          size='md'
          value={email}
          onChange={setEmail}
          placeholder={t('emailForm.emailPlaceholder')}
        >
          <SimpleInput.Container>
            <SimpleInput.Editor type='email' autoComplete='email' />
          </SimpleInput.Container>
        </SimpleInput>

        <SimpleInput
          size='md'
          value={password}
          onChange={setPassword}
          placeholder={t('emailForm.passwordPlaceholder')}
        >
          <SimpleInput.Container>
            <SimpleInput.Editor
              type='password'
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </SimpleInput.Container>
        </SimpleInput>

        <Button type='submit' variant='primary' size='lg' disabled={loading}>
          {loading ? (
            <Spinner size='2xs' className='border-white border-r-transparent' />
          ) : (
            t(mode === 'login' ? 'emailForm.loginButton' : 'emailForm.registerButton')
          )}
        </Button>

        <Button
          type='button'
          variant='secondary'
          size='sm'
          disabled={loading}
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        >
          {t(mode === 'login' ? 'emailForm.toRegister' : 'emailForm.toLogin')}
        </Button>

        <div className='text-center text-xs text-muted'>{t('emailForm.or')}</div>

        <Button
          type='button'
          variant='dark'
          size='md'
          disabled={loading}
          onClick={handleTelegramLogin}
        >
          <Telegram />
          {t('emailForm.telegramButton')}
        </Button>
      </form>
    </Page>
  );
}

export default Login;
